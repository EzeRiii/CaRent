import { useCallback, useMemo, useState } from "react";
import { useAuth } from "./useAuth";
import { useBookings } from "./useBookings";
import { removeRating, saveRating } from "../services/ratingService";
import { LOAD_STATUS } from "../constants/loadStatus";
import { completedTripsFor } from "../utils/bookings";

// car: the listing being viewed ({ id, owner_id, ... }).
// A renter can rate a car once a trip they booked on it has ended.
export function useRateCar(car) {
  const { user } = useAuth();
  const { bookings, status: bookingsStatus } = useBookings();
  const isOwner = Boolean(user) && user.uid === car.owner_id;

  const hasTrip = useMemo(
    () => Boolean(user) && !isOwner && completedTripsFor(bookings, car.id, user.uid).length > 0,
    [bookings, car.id, user, isOwner],
  );
  const checking = Boolean(user) && !isOwner && bookingsStatus === LOAD_STATUS.LOADING;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Resolves to the new { avg_rating, rating_count }, or null if it failed
  const run = useCallback(async (action) => {
    setSaving(true);
    setError("");
    try {
      return await action();
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  }, []);

  const submit = useCallback(
    (values) => run(() => saveRating(car.id, user, values)),
    [run, car.id, user],
  );
  const remove = useCallback(
    () => run(() => removeRating(car.id, user.uid)),
    [run, car.id, user],
  );
  const clearError = useCallback(() => setError(""), []);

  return { isOwner, hasTrip, checking, saving, error, submit, remove, clearError };
}
