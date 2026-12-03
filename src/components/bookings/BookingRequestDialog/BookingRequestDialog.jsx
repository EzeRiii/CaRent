import { useState } from "react";
import Modal from "../../common/Modal/Modal";
import Button from "../../common/Button/Button";
import FormField from "../../common/FormField/FormField";
import { todayInputValue } from "../../../utils/availability";
import { formatPrice } from "../../../utils/formatters";
import {
  addDays,
  bookingTotal,
  countDays,
  hasDateErrors,
  validateBookingDates,
} from "../../../utils/bookings";
import styles from "./BookingRequestDialog.module.css";

function RequestForm({ car, onSubmit, onCancel }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [touched, setTouched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const errors = validateBookingDates(start, end);
  const valid = !hasDateErrors(errors);
  const days = valid ? countDays(start, end) : 0;
  const today = todayInputValue();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    setBusy(true);
    setError("");
    try {
      await onSubmit({ start, end });
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <p className={styles.text}>
        Ask the owner for <strong>{car.model}</strong>. Nothing is charged: you agree on pick-up and
        payment in the chat.
      </p>

      <div className={styles.dates}>
        <FormField
          label="Pick-up"
          name="start"
          type="date"
          min={today}
          value={start}
          onChange={(e) => {
            setStart(e.target.value);
            // keep the return date after the pick-up date
            if (end && e.target.value && end <= e.target.value) setEnd("");
          }}
          error={touched ? errors.start : ""}
        />
        <FormField
          label="Return"
          name="end"
          type="date"
          min={start ? addDays(start, 1) : addDays(today, 1)}
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          error={touched ? errors.end : ""}
        />
      </div>

      <p className={styles.total} aria-live="polite">
        {valid ? (
          <>
            {days} {days === 1 ? "day" : "days"} × {formatPrice(car.price_per_day)} ={" "}
            <strong>{formatPrice(bookingTotal(car.price_per_day, days))}</strong>
          </>
        ) : (
          <>{formatPrice(car.price_per_day)} per day</>
        )}
      </p>

      {error && (
        <p className={styles.error} role="alert">
          {error}
        </p>
      )}

      <div className={styles.actions}>
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" loading={busy}>
          Send request
        </Button>
      </div>
    </form>
  );
}

// "Request to book" popup. onSubmit({ start, end }) should throw an Error to show a message.
export default function BookingRequestDialog({ open, car, onSubmit, onClose }) {
  return (
    <Modal open={open} title="Request to book" onClose={onClose}>
      {car && <RequestForm car={car} onSubmit={onSubmit} onCancel={onClose} />}
    </Modal>
  );
}
