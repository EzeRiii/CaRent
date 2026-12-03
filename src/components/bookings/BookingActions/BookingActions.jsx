import { useState } from "react";
import Button from "../../common/Button/Button";
import ConfirmDialog from "../../common/ConfirmDialog/ConfirmDialog";
import { BOOKING_STATUS } from "../../../constants/bookingStatus";
import { useAuth } from "../../../hooks/useAuth";
import { useBookings } from "../../../hooks/useBookings";
import { canChangeStatus, formatDateRange, tripPhase } from "../../../utils/bookings";
import styles from "./BookingActions.module.css";

const { ACCEPTED, DECLINED, CANCELLED, COMPLETED } = BOOKING_STATUS;

// The buttons this person may press on a booking: Accept and Decline for the owner of a
// pending request, Cancel for the renter (or either side once it is accepted), and
// Mark as returned for either side once the trip has started.
// Accepting happens straight away. Declining, cancelling and returning ask first.
export default function BookingActions({ booking }) {
  const { user } = useAuth();
  const { changeStatus } = useBookings();
  const [busy, setBusy] = useState("");
  const [confirming, setConfirming] = useState("");
  const [error, setError] = useState("");

  const can = (next) => canChangeStatus(booking, user.uid, next);
  // A trip that has started can't be cancelled from here
  const canCancel = can(CANCELLED) && tripPhase(booking) !== "active" && tripPhase(booking) !== "completed";
  // Returning the car is what lets the renter rate it. Only a trip that has started can end.
  const canReturn = can(COMPLETED) && tripPhase(booking) === "active";
  const canAccept = can(ACCEPTED);
  const canDecline = can(DECLINED);
  if (!canAccept && !canDecline && !canCancel && !canReturn) return null;

  const run = async (next) => {
    setBusy(next);
    setError("");
    try {
      await changeStatus(booking, next);
      setConfirming("");
    } catch (err) {
      setError(err.message);
      setConfirming("");
    } finally {
      setBusy("");
    }
  };

  const isOwner = user.uid === booking.owner_id;
  const cancelLabel = booking.status === ACCEPTED ? "Cancel trip" : "Cancel request";
  const person = isOwner ? booking.renterName : booking.ownerName;
  const range = formatDateRange(booking.start_date, booking.end_date);

  const confirmText = {
    [DECLINED]: {
      title: "Decline this request?",
      message: `${person} will be told you declined ${range} for the ${booking.carModel}.`,
      label: "Decline",
    },
    [COMPLETED]: {
      title: "Mark this trip as returned?",
      message: `The ${booking.carModel} is back. The trip is marked completed and ${isOwner ? person : "you"} can rate the car. This can't be undone.`,
      label: "Yes, returned",
    },
    [CANCELLED]: {
      title: booking.status === ACCEPTED ? "Cancel this trip?" : "Cancel this request?",
      message: `${range} for the ${booking.carModel} will be cancelled and ${person} will be told.`,
      label: "Yes, cancel",
    },
  }[confirming];

  return (
    <div className={styles.wrap}>
      <div className={styles.actions}>
        {canAccept && (
          <Button loading={busy === ACCEPTED} disabled={Boolean(busy)} onClick={() => run(ACCEPTED)}>
            Accept
          </Button>
        )}
        {canDecline && (
          <Button variant="secondary" disabled={Boolean(busy)} onClick={() => setConfirming(DECLINED)}>
            Decline
          </Button>
        )}
        {canReturn && (
          <Button disabled={Boolean(busy)} onClick={() => setConfirming(COMPLETED)}>
            Mark as returned
          </Button>
        )}
        {canCancel && (
          <Button variant="secondary" disabled={Boolean(busy)} onClick={() => setConfirming(CANCELLED)}>
            {cancelLabel}
          </Button>
        )}
      </div>
      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}
      <ConfirmDialog
        open={Boolean(confirmText)}
        title={confirmText?.title ?? ""}
        message={confirmText?.message ?? ""}
        confirmLabel={confirmText?.label}
        busy={Boolean(busy)}
        onConfirm={() => run(confirming)}
        onCancel={() => setConfirming("")}
      />
    </div>
  );
}
