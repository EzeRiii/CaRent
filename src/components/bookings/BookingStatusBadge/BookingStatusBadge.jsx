import { BOOKING_LABEL } from "../../../constants/bookingStatus";
import { tripPhase } from "../../../utils/bookings";
import styles from "./BookingStatusBadge.module.css";

export default function BookingStatusBadge({ booking }) {
  const phase = tripPhase(booking);
  return (
    <span className={`${styles.badge} ${styles[phase] ?? ""}`}>
      {BOOKING_LABEL[phase] ?? phase}
    </span>
  );
}
