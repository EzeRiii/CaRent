import { useState } from "react";
import RatePopup from "../RatePopup/RatePopup";
import RatingsSection from "../RatingsSection/RatingsSection";
import { useAuth } from "../../../hooks/useAuth";
import { useRateCar } from "../../../hooks/useRateCar";
import { useRatings } from "../../../hooks/useRatings";
import { LOAD_STATUS } from "../../../constants/loadStatus";

// The Ratings card on a listing, with its list, the rule for who can rate, and the popup.
export default function ListingRatings({ car, isOwner }) {
  const { user } = useAuth();
  const { ratings, status, retry } = useRatings(car.id);
  const { hasTrip, checking, saving, error, submit, remove, clearError } = useRateCar(car);
  const [open, setOpen] = useState(false);
  // The new average, once this user has rated or removed a rating
  const [summary, setSummary] = useState(null);

  const mine = user ? (ratings.find((r) => r.id === user.uid) ?? null) : null;
  const canRate = hasTrip && !checking;

  let hint = "";
  if (!user) hint = "Log in to rate a car after your trip.";
  else if (!checking && !hasTrip) {
    hint = "You can rate this car once your trip has ended. When the car is back, mark the trip as returned on the Bookings page.";
  }

  const close = () => {
    setOpen(false);
    clearError();
  };

  const finish = (result) => {
    if (!result) return; // the popup shows the error and stays open
    setSummary(result);
    setOpen(false);
    retry();
  };

  return (
    <>
      <RatingsSection
        avg={summary ? summary.avg_rating : car.avg_rating}
        count={summary ? summary.rating_count : car.rating_count}
        ratings={ratings}
        isOwner={isOwner}
        canRate={canRate}
        hasRated={Boolean(mine)}
        hint={hint}
        onRate={() => setOpen(true)}
        loadFailed={status === LOAD_STATUS.ERROR}
        onRetry={retry}
      />
      {open && (
        <RatePopup
          carModel={car.model}
          initial={mine}
          saving={saving}
          error={error}
          onSubmit={async (values) => finish(await submit(values))}
          onRemove={async () => finish(await remove())}
          onClose={close}
        />
      )}
    </>
  );
}
