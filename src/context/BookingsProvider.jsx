import { useCallback, useEffect, useMemo, useState } from "react";
import { BookingsContext } from "./BookingsContext";
import { useAuth } from "../hooks/useAuth";
import { BOOKING_STATUS } from "../constants/bookingStatus";
import { LOAD_STATUS } from "../constants/loadStatus";
import { createBooking, setBookingStatus, subscribeToBookings } from "../services/bookingService";
import { findClash } from "../utils/bookings";

// One shared, live list of the logged-in user's bookings (as owner or renter),
// so the navbar badge, listing page, chat and Bookings page always agree.
const EMPTY = [];

export default function BookingsProvider({ children }) {
  const { user } = useAuth();
  const uid = user?.uid;
  const [state, setState] = useState({ uid: null, bookings: EMPTY, error: false });

  useEffect(() => {
    if (!uid) return;
    return subscribeToBookings(
      uid,
      (bookings) => setState({ uid, bookings, error: false }),
      () => setState({ uid, bookings: EMPTY, error: true }),
    );
  }, [uid]);

  const ready = Boolean(uid) && state.uid === uid;
  const bookings = ready ? state.bookings : EMPTY;
  const status = !uid
    ? LOAD_STATUS.READY
    : !ready
      ? LOAD_STATUS.LOADING
      : state.error
        ? LOAD_STATUS.ERROR
        : LOAD_STATUS.READY;

  const requestBooking = useCallback(
    (car, dates) => createBooking(car, user, dates, bookings),
    [user, bookings],
  );

  // Throws an Error with a readable message
  const changeStatus = useCallback(
    async (booking, next) => {
      if (next === BOOKING_STATUS.ACCEPTED) {
        const clash = findClash(booking, bookings);
        if (clash) {
          throw new Error("Those dates overlap a trip you already accepted for this car.");
        }
      }
      await setBookingStatus(booking, uid, next);
    },
    [bookings, uid],
  );

  // Requests waiting for this user to answer (as the owner)
  const pendingRequests = useMemo(
    () =>
      bookings.filter((b) => b.owner_id === uid && b.status === BOOKING_STATUS.PENDING).length,
    [bookings, uid],
  );

  const value = useMemo(
    () => ({ bookings, status, pendingRequests, requestBooking, changeStatus }),
    [bookings, status, pendingRequests, requestBooking, changeStatus],
  );

  return <BookingsContext.Provider value={value}>{children}</BookingsContext.Provider>;
}
