import { useState } from "react";
import { MdEventBusy } from "react-icons/md";
import BookingCard from "../../components/bookings/BookingCard/BookingCard";
import Button from "../../components/common/Button/Button";
import ErrorState from "../../components/common/ErrorState/ErrorState";
import Spinner from "../../components/common/Spinner/Spinner";
import { useAuth } from "../../hooks/useAuth";
import { useBookings } from "../../hooks/useBookings";
import { useRemovedCarIds } from "../../hooks/useRemovedCarIds";
import { pluralize } from "../../utils/formatters";
import { ROUTES } from "../../constants/routePaths";
import { LOAD_STATUS } from "../../constants/loadStatus";
import styles from "./BookingsPage.module.css";

const TAB = { TRIPS: "trips", REQUESTS: "requests" };

export default function BookingsPage() {
  const { user } = useAuth();
  const { bookings, status, pendingRequests } = useBookings();
  // Owners with something waiting land on their requests; everyone else on their trips
  const [picked, setPicked] = useState(null);
  const tab = picked ?? (pendingRequests > 0 ? TAB.REQUESTS : TAB.TRIPS);

  // Bookings for listings that have since been deleted are tucked away (they can be shown)
  const removedCars = useRemovedCarIds(bookings.map((b) => b.car_id));
  const [showRemoved, setShowRemoved] = useState(false);
  const isRemoved = (b) => removedCars.has(b.car_id);

  const allTrips = bookings.filter((b) => b.renter_id === user.uid);
  const allRequests = bookings.filter((b) => b.owner_id === user.uid);
  const trips = allTrips.filter((b) => !isRemoved(b));
  const requests = allRequests.filter((b) => !isRemoved(b));
  const all = tab === TAB.TRIPS ? allTrips : allRequests;
  const hiddenCount = all.length - (tab === TAB.TRIPS ? trips : requests).length;
  const shown = showRemoved ? all : tab === TAB.TRIPS ? trips : requests;

  let body;
  if (status === LOAD_STATUS.LOADING) {
    body = <Spinner />;
  } else if (status === LOAD_STATUS.ERROR) {
    body = (
      <ErrorState
        message="Couldn't load your bookings. Check your connection and try again."
        onRetry={() => window.location.reload()}
      />
    );
  } else if (shown.length === 0) {
    body = (
      <div className={styles.empty}>
        <span className={styles.emptyIcon} aria-hidden="true">
          <MdEventBusy size={32} />
        </span>
        <p className={styles.emptyTitle}>
          {tab === TAB.TRIPS ? "No trips yet" : "No booking requests yet"}
        </p>
        <p className={styles.emptyText}>
          {tab === TAB.TRIPS
            ? "Find a car and send the owner a request for your dates."
            : "When someone asks to rent one of your cars, it shows up here."}
        </p>
        <Button to={tab === TAB.TRIPS ? ROUTES.BROWSE : ROUTES.CREATE_LISTING}>
          {tab === TAB.TRIPS ? "Browse cars" : "Create listing"}
        </Button>
      </div>
    );
  } else {
    body = (
      <ul className={styles.list}>
        {shown.map((booking) => (
          <li key={booking.id}>
            <BookingCard booking={booking} asOwner={tab === TAB.REQUESTS} removed={isRemoved(booking)} />
          </li>
        ))}
      </ul>
    );
  }

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <header className={styles.header}>
          <h1 className={styles.title}>Bookings</h1>
          <p className={styles.subtitle}>
            Trips you asked for, and requests for your cars. Nothing is charged here: agree on pick-up
            and payment in the chat.
          </p>
        </header>

        <div className={styles.tabs} role="group" aria-label="Show">
          <button
            type="button"
            className={styles.tab}
            aria-pressed={tab === TAB.TRIPS}
            onClick={() => setPicked(TAB.TRIPS)}
          >
            My trips
            <span className={styles.count}>{trips.length}</span>
          </button>
          <button
            type="button"
            className={styles.tab}
            aria-pressed={tab === TAB.REQUESTS}
            onClick={() => setPicked(TAB.REQUESTS)}
          >
            Requests for my cars
            <span className={styles.count}>{requests.length}</span>
            {pendingRequests > 0 && (
              <span className={styles.pending}>{pendingRequests} new</span>
            )}
          </button>
        </div>

        <div className={styles.panel}>
          {body}
          {status === LOAD_STATUS.READY && hiddenCount > 0 && (
            <button type="button" className={styles.showRemoved} onClick={() => setShowRemoved((on) => !on)}>
              {showRemoved
                ? `Hide ${pluralize(hiddenCount, "booking")} for removed listings`
                : `Show ${pluralize(hiddenCount, "booking")} for removed listings`}
            </button>
          )}
        </div>
      </div>
    </main>
  );
}
