import { Link } from "react-router-dom";
import { MdEvent } from "react-icons/md";
import BookingActions from "../BookingActions/BookingActions";
import BookingStatusBadge from "../BookingStatusBadge/BookingStatusBadge";
import { ROUTES } from "../../../constants/routePaths";
import { formatPrice } from "../../../utils/formatters";
import { formatDateRange } from "../../../utils/bookings";
import styles from "./BookingBanner.module.css";

// booking: from bookingForChat. compact: the small dock window, which only links to the full page.
export default function BookingBanner({ booking, compact = false }) {
  if (!booking) return null;

  return (
    <div className={`${styles.banner} ${compact ? styles.compact : ""}`}>
      <MdEvent size={18} className={styles.icon} aria-hidden="true" />
      <div className={styles.text}>
        <span className={styles.line}>
          <strong>{formatDateRange(booking.start_date, booking.end_date)}</strong>
          <BookingStatusBadge booking={booking} />
        </span>
        <span className={styles.meta}>{formatPrice(booking.total)} total</span>
      </div>
      {compact ? (
        <Link to={ROUTES.BOOKINGS} className={styles.link}>
          View
        </Link>
      ) : (
        <BookingActions booking={booking} />
      )}
    </div>
  );
}
