import { Link } from "react-router-dom";
import { MdChatBubbleOutline, MdEvent, MdLocationOn } from "react-icons/md";
import BookingActions from "../BookingActions/BookingActions";
import BookingStatusBadge from "../BookingStatusBadge/BookingStatusBadge";
import CarPhoto from "../../cars/CarPhoto/CarPhoto";
import { buildPath } from "../../../constants/routePaths";
import { formatHostName, formatPrice, pluralize } from "../../../utils/formatters";
import { formatDateRange } from "../../../utils/bookings";
import styles from "./BookingCard.module.css";

// One booking on the Bookings page. asOwner: the viewer is the car's owner,
// so the other person is the renter. removed: the listing has since been deleted.
export default function BookingCard({ booking, asOwner, removed = false }) {
  const other = formatHostName(asOwner ? booking.renterName : booking.ownerName);

  return (
    <article className={styles.card}>
      <div className={styles.photo}>
        <CarPhoto src={booking.carPhotoUrl} alt={booking.carModel} />
      </div>

      <div className={styles.info}>
        <div className={styles.headline}>
          <h3 className={styles.title}>
            {removed ? (
              booking.carModel
            ) : (
              <Link to={buildPath.listing(booking.car_id)} className={styles.titleLink}>
                {booking.carModel}
              </Link>
            )}
          </h3>
          <BookingStatusBadge booking={booking} />
          {removed && <span className={styles.removed}>Listing removed</span>}
        </div>

        <p className={styles.who}>
          {asOwner ? "Requested by" : "Owner"} <strong>{other}</strong>
        </p>

        <ul className={styles.facts}>
          <li className={styles.fact}>
            <MdEvent size={16} aria-hidden="true" />
            {formatDateRange(booking.start_date, booking.end_date)} · {pluralize(booking.days, "day")}
          </li>
          {booking.carLocation && (
            <li className={styles.fact}>
              <MdLocationOn size={16} aria-hidden="true" />
              {booking.carLocation}
            </li>
          )}
        </ul>

        <p className={styles.total}>
          {formatPrice(booking.total)}
          <span className={styles.totalNote}> total · {formatPrice(booking.pricePerDay)}/day</span>
        </p>

        <div className={styles.footer}>
          <BookingActions booking={booking} />
          <Link to={buildPath.chat(booking.conversationId)} className={styles.chat}>
            <MdChatBubbleOutline size={18} aria-hidden="true" />
            Open chat
          </Link>
        </div>
      </div>
    </article>
  );
}
