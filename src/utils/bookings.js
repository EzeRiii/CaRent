import { BOOKING_STATUS } from "../constants/bookingStatus";
import { fromInputValue, toInputValue, todayInputValue } from "./availability";

// Booking dates are plain "YYYY-MM-DD" text, the same value a date input holds.
// That keeps them free of time zones and lets them be compared as text.

const MS_PER_DAY = 24 * 60 * 60 * 1000;

function dayNumber(value) {
  const [year, month, day] = value.split("-").map(Number);
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

// Pick-up on the 5th and return on the 8th is 3 days.
export function countDays(start, end) {
  return dayNumber(end) - dayNumber(start);
}

// "2026-12-05" + 1 -> "2026-12-06"
export function addDays(value, days) {
  const date = fromInputValue(value);
  date.setDate(date.getDate() + days);
  return toInputValue(date);
}

export function bookingTotal(pricePerDay, days) {
  return pricePerDay * days;
}

const isValidDate = (value) => Boolean(value) && !Number.isNaN(fromInputValue(value)?.getTime());

// Returns { start, end } error messages (empty string when fine).
export function validateBookingDates(start, end, { now = new Date(), minStart } = {}) {
  const today = todayInputValue(now);
  const earliest = minStart && minStart > today ? minStart : today;
  const errors = { start: "", end: "" };

  if (!start) errors.start = "Choose a pick-up date.";
  else if (!isValidDate(start)) errors.start = "Enter a valid date.";
  else if (start < earliest) {
    errors.start = earliest === today ? "Pick today or a later date." : "The owner says it isn't free before then.";
  }

  if (!end) errors.end = "Choose a return date.";
  else if (!isValidDate(end)) errors.end = "Enter a valid date.";
  else if (!errors.start && end <= start) errors.end = "Return must be after pick-up.";

  return errors;
}

export const hasDateErrors = (errors) => Boolean(errors.start || errors.end);

// Two trips clash when they share any night: [start, end) ranges overlap.
export function overlaps(a, b) {
  return a.start_date < b.end_date && b.start_date < a.end_date;
}

// pending | declined | cancelled | completed stay as they are. An accepted booking becomes
// upcoming, active or completed depending on today's date.
export function tripPhase(booking, now = new Date()) {
  if (booking.status !== BOOKING_STATUS.ACCEPTED) return booking.status;
  const today = todayInputValue(now);
  if (booking.end_date <= today) return "completed";
  if (booking.start_date <= today) return "active";
  return "upcoming";
}

export const isTripOver = (booking, now = new Date()) => tripPhase(booking, now) === "completed";

// The renter's trips that count as having rented this car
export function completedTripsFor(bookings, carId, renterId, now = new Date()) {
  return bookings.filter(
    (b) => b.car_id === carId && b.renter_id === renterId && isTripOver(b, now),
  );
}

// An accepted booking that shares dates with this one (for the owner, before accepting)
export function findClash(booking, bookings) {
  return bookings.find(
    (other) =>
      other.id !== booking.id &&
      other.car_id === booking.car_id &&
      other.status === BOOKING_STATUS.ACCEPTED &&
      overlaps(booking, other),
  );
}

// "Dec 5 – Dec 8" (year added when it isn't this year)
export function formatDateRange(start, end, now = new Date()) {
  const fmt = (value) => {
    const date = fromInputValue(value);
    const options = { month: "short", day: "numeric" };
    if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
    return date.toLocaleDateString("en-US", options);
  };
  return `${fmt(start)} – ${fmt(end)}`;
}

// The booking a chat is about: the one still open (a pending request or an accepted trip)
// if there is one, otherwise the latest. conversation: { carId, renterId }
export function bookingForChat(bookings, conversation) {
  if (!conversation) return null;
  const mine = bookings.filter(
    (b) => b.car_id === conversation.carId && b.renter_id === conversation.renterId,
  );
  const open = mine.find(
    (b) => b.status === BOOKING_STATUS.PENDING || b.status === BOOKING_STATUS.ACCEPTED,
  );
  return open ?? mine[0] ?? null;
}

// Who may move a booking to which status. The rules in firebase/firestore.rules say the same.
export function canChangeStatus(booking, uid, next) {
  const isOwner = uid === booking.owner_id;
  const isRenter = uid === booking.renter_id;
  const { PENDING, ACCEPTED, DECLINED, CANCELLED, COMPLETED } = BOOKING_STATUS;
  if (booking.status === PENDING) {
    if (next === ACCEPTED || next === DECLINED) return isOwner;
    if (next === CANCELLED) return isRenter;
  }
  // Either of them can cancel an accepted trip, or mark it returned (the buttons only offer
  // "returned" once the trip has started)
  if (booking.status === ACCEPTED && (next === CANCELLED || next === COMPLETED)) {
    return isOwner || isRenter;
  }
  return false;
}

// What to do with a car's bookings when its owner deletes the listing:
// requests still waiting are declined, accepted trips that haven't started are cancelled.
// Trips under way or finished are left as they are. Returns [{ booking, next }].
export function bookingsToCloseForRemovedCar(bookings, carId, now = new Date()) {
  return bookings
    .filter((b) => b.car_id === carId)
    .map((b) => {
      if (b.status === BOOKING_STATUS.PENDING) return { booking: b, next: BOOKING_STATUS.DECLINED };
      if (tripPhase(b, now) === "upcoming") return { booking: b, next: BOOKING_STATUS.CANCELLED };
      return null;
    })
    .filter(Boolean);
}
