import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { db } from "../config/firebase";
import { BOOKING_STATUS } from "../constants/bookingStatus";
import { buildConversationId, openConversation, sendMessage } from "./messageService";
import {
  bookingTotal,
  bookingsToCloseForRemovedCar,
  canChangeStatus,
  countDays,
  formatDateRange,
  hasDateErrors,
  overlaps,
  validateBookingDates,
} from "../utils/bookings";
import { formatPrice } from "../utils/formatters";
import { friendlyMessage } from "../utils/errors";

const BOOKINGS = "bookings";
const SAVE_ERROR = "Couldn't send the request. Please try again.";
const UPDATE_ERROR = "Couldn't update the booking. Please try again.";

const toDate = (value) => (typeof value?.toDate === "function" ? value.toDate() : null);

function toBooking(id, data) {
  return {
    id,
    car_id: data.car_id,
    carModel: data.car_model,
    carPhotoUrl: data.car_photo_url ?? "",
    carLocation: data.car_location ?? "",
    pricePerDay: data.price_per_day,
    owner_id: data.owner_id,
    ownerName: data.owner_name,
    renter_id: data.renter_id,
    renterName: data.renter_name,
    conversationId: data.conversation_id,
    start_date: data.start_date,
    end_date: data.end_date,
    days: data.days,
    total: data.total,
    status: data.status,
    createdAt: toDate(data.created_at),
    updatedAt: toDate(data.updated_at),
  };
}

// Tells the other person in the chat what happened. Best effort: the booking itself
// is already saved, so a failed chat message never fails the booking.
async function tellInChat(booking, senderUid, text) {
  try {
    await sendMessage(
      { id: booking.conversationId, ownerId: booking.owner_id, renterId: booking.renter_id },
      { uid: senderUid },
      text,
    );
  } catch (error) {
    console.error(error);
  }
}

const summary = (b) =>
  `${formatDateRange(b.start_date, b.end_date)} (${b.days} ${b.days === 1 ? "day" : "days"}, ${formatPrice(b.total)} total)`;

// All bookings the user is part of (as owner or renter), live, newest first.
// Returns an unsubscribe function.
export function subscribeToBookings(uid, onChange, onError) {
  const q = query(collection(db, BOOKINGS), where("participants", "array-contains", uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const bookings = snapshot.docs
        .map((d) => toBooking(d.id, d.data({ serverTimestamps: "estimate" })))
        .sort((a, b) => (b.createdAt?.getTime() ?? 0) - (a.createdAt?.getTime() ?? 0));
      onChange(bookings);
    },
    onError,
  );
}

// car: the listing. renter: { uid, name }. existing: the renter's current bookings.
// dates: { start, end } as "YYYY-MM-DD". Returns the new booking's id.
export async function createBooking(car, renter, { start, end }, existing = []) {
  if (car.owner_id === renter.uid) throw new Error("You can't book your own listing.");

  const errors = validateBookingDates(start, end);
  if (hasDateErrors(errors)) throw new Error(errors.start || errors.end);

  const dates = { start_date: start, end_date: end };
  const clash = existing.find(
    (b) =>
      b.car_id === car.id &&
      b.renter_id === renter.uid &&
      (b.status === BOOKING_STATUS.PENDING || b.status === BOOKING_STATUS.ACCEPTED) &&
      overlaps(b, dates),
  );
  if (clash) throw new Error("You already have a request for this car on those dates.");

  const days = countDays(start, end);
  const total = bookingTotal(car.price_per_day, days);

  try {
    // The chat is where the owner and renter talk, so it exists before the request does
    await openConversation(car, renter);

    const data = {
      car_id: car.id,
      car_model: car.model,
      car_photo_url: car.photo_url ?? "",
      car_location: car.location ?? "",
      price_per_day: car.price_per_day,
      owner_id: car.owner_id,
      owner_name: car.owner_name ?? "Owner",
      renter_id: renter.uid,
      renter_name: renter.name || "Renter",
      participants: [car.owner_id, renter.uid],
      conversation_id: buildConversationId(car.id, renter.uid),
      ...dates,
      days,
      total,
      status: BOOKING_STATUS.PENDING,
      created_at: serverTimestamp(),
      updated_at: serverTimestamp(),
    };
    const ref = await addDoc(collection(db, BOOKINGS), data);

    const booking = toBooking(ref.id, data);
    await tellInChat(booking, renter.uid, `Booking request: ${summary(booking)}.`);
    return ref.id;
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(SAVE_ERROR, error), { cause: error });
  }
}

const MESSAGE = {
  [BOOKING_STATUS.ACCEPTED]: (b) => `Booking accepted: ${summary(b)}.`,
  [BOOKING_STATUS.DECLINED]: (b) => `Booking declined: ${summary(b)}.`,
  [BOOKING_STATUS.CANCELLED]: (b) => `Booking cancelled: ${summary(b)}.`,
  [BOOKING_STATUS.COMPLETED]: (b) => `Trip marked as returned: ${summary(b)}. You can now rate the car.`,
};

// note: an extra sentence for the chat message (e.g. why it was cancelled)
export async function setBookingStatus(booking, uid, next, note = "") {
  if (!canChangeStatus(booking, uid, next)) throw new Error("That change isn't allowed.");
  try {
    await updateDoc(doc(db, BOOKINGS, booking.id), {
      status: next,
      updated_at: serverTimestamp(),
    });
  } catch (error) {
    console.error(error);
    throw new Error(friendlyMessage(UPDATE_ERROR, error), { cause: error });
  }
  await tellInChat(booking, uid, [MESSAGE[next](booking), note].filter(Boolean).join(" "));
}

// Before a listing is deleted: decline its waiting requests and cancel its upcoming trips,
// telling each renter in the chat. Stops at the first failure (the listing then stays).
export async function closeBookingsForRemovedCar(bookings, carId, uid) {
  for (const { booking, next } of bookingsToCloseForRemovedCar(bookings, carId)) {
    await setBookingStatus(booking, uid, next, "The owner removed this listing.");
  }
}
