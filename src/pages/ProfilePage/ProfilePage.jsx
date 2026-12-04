import { useCallback, useEffect, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { MdDirectionsCar, MdFavoriteBorder, MdStar } from "react-icons/md";
import CarGrid from "../../components/cars/CarGrid/CarGrid";
import FilterChip from "../../components/cars/FilterChip/FilterChip";
import MyListingsPanel from "../../components/profile/MyListingsPanel/MyListingsPanel";
import ProfileHero from "../../components/profile/ProfileHero/ProfileHero";
import Button from "../../components/common/Button/Button";
import Toast from "../../components/common/Toast/Toast";
import { useAuth } from "../../hooks/useAuth";
import { useMyCars } from "../../hooks/useMyCars";
import { useSavedCars } from "../../hooks/useSavedCars";
import { useStartChat } from "../../hooks/useStartChat";
import { buildPath, ROUTES } from "../../constants/routePaths";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { summarizeRatings } from "../../utils/profileStats";
import { formatCount, formatMonthYear, formatRating, maskEmail } from "../../utils/formatters";
import styles from "./ProfilePage.module.css";

const TAB = { LISTINGS: "listings", SAVED: "saved" };

// My profile: the logged-in user's details, stats, listings and saved cars.
export default function ProfilePage() {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  // Everything for "My listings": the cars plus mark rented / available, delete
  const listings = useMyCars();
  const myCars = listings.cars;
  const listingsStatus = listings.status;
  const {
    savedCars,
    favoriteIds,
    status: savedStatus,
    retry: retrySaved,
    toggleFavorite,
    error: favoriteError,
    clearError,
  } = useSavedCars();
  const { startChat, error: chatError } = useStartChat();

  const [tab, setTab] = useState(TAB.LISTINGS);
  // "Profile saved." after coming back from Edit profile
  const [notice, setNotice] = useState(location.state?.notice ?? "");

  // Clear the one-time notice from history so a refresh doesn't show it again
  useEffect(() => {
    if (location.state?.notice) navigate(location.pathname, { replace: true, state: null });
  }, [location, navigate]);

  const dismissToast = useCallback(() => {
    setNotice("");
    clearError();
  }, [clearError]);

  const listingsReady = listingsStatus === LOAD_STATUS.READY;
  const savedReady = savedStatus === LOAD_STATUS.READY;
  const ratings = summarizeRatings(myCars);

  const showingListings = tab === TAB.LISTINGS;
  const activeCars = showingListings ? myCars : savedCars;
  const activeStatus = showingListings ? listingsStatus : savedStatus;
  const isEmpty = activeStatus === LOAD_STATUS.READY && activeCars.length === 0;

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to={ROUTES.BROWSE} className={styles.crumbLink}>
            Marketplace
          </Link>
          <span aria-hidden="true">/</span>
          <span className={styles.crumbCurrent} aria-current="page">
            My profile
          </span>
        </nav>

        <ProfileHero
          name={user.name || "Your name"}
          photoUrl={user.photo_url}
          photoEditPath={ROUTES.EDIT_PROFILE}
          details={[
            maskEmail(user.email),
            user.city || "City not set",
            listingsReady &&
              (ratings.avg == null ? (
                "New owner"
              ) : (
                <>
                  <MdStar size={16} className={styles.star} aria-hidden="true" />
                  {formatRating(ratings.avg)} ({formatCount(ratings.count)}{" "}
                  {ratings.count === 1 ? "rating" : "ratings"})
                </>
              )),
            listingsReady && `${myCars.length} ${myCars.length === 1 ? "car" : "cars"} listed`,
            savedReady && `${savedCars.length} saved`,
            user.created_at instanceof Date && `Member since ${formatMonthYear(user.created_at)}`,
          ]}
          bio={
            user.bio || (
              <span className={styles.muted}>
                Add a short bio so owners and renters know who they&apos;re talking to.
              </span>
            )
          }
        >
          <Button to={ROUTES.EDIT_PROFILE}>Edit profile</Button>
          <Button variant="secondary" to={buildPath.userProfile(user.uid)}>
            View public profile
          </Button>
        </ProfileHero>

        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <div className={styles.tabs} role="group" aria-label="Show">
              <FilterChip
                label={listingsReady ? `My listings (${myCars.length})` : "My listings"}
                selected={showingListings}
                onClick={() => setTab(TAB.LISTINGS)}
              />
              <FilterChip
                label={savedReady ? `Saved cars (${savedCars.length})` : "Saved cars"}
                selected={!showingListings}
                onClick={() => setTab(TAB.SAVED)}
              />
            </div>
            {showingListings && myCars.length > 0 && (
              <Button to={ROUTES.CREATE_LISTING}>Create listing</Button>
            )}
          </div>

          {isEmpty ? (
            <EmptyTab listings={showingListings} />
          ) : showingListings ? (
            <MyListingsPanel {...listings} />
          ) : (
            <CarGrid
              cars={savedCars}
              status={savedStatus}
              favoriteIds={favoriteIds}
              onFavorite={toggleFavorite}
              onMessage={startChat}
              onRetry={retrySaved}
              getDetailPath={buildPath.listing}
            />
          )}
        </div>
      </div>

      <Toast message={notice || favoriteError || chatError} onDismiss={dismissToast} />
    </main>
  );
}

function EmptyTab({ listings }) {
  const Icon = listings ? MdDirectionsCar : MdFavoriteBorder;
  return (
    <div className={styles.empty}>
      <span className={styles.emptyIcon} aria-hidden="true">
        <Icon size={32} />
      </span>
      <h2 className={styles.emptyTitle}>
        {listings ? "You haven't listed a car yet" : "No saved cars yet"}
      </h2>
      <p className={styles.emptyText}>
        {listings
          ? "Post your car and renters around Cebu can message you about it."
          : "Tap the heart on any listing to keep it here for later."}
      </p>
      {listings ? (
        <Button to={ROUTES.CREATE_LISTING}>Create listing</Button>
      ) : (
        <Button to={ROUTES.BROWSE}>Browse cars</Button>
      )}
    </div>
  );
}