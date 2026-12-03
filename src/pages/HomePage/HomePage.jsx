import { useEffect, useMemo, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  FiSearch,
  FiMapPin,
  FiMessageCircle,
  FiKey,
  FiArrowRight,
  FiHeart,
  FiCheckCircle,
  FiPlusCircle,
} from "react-icons/fi";
import HeroArt from "../../components/home/HeroArt";
import Button from "../../components/common/Button/Button";
import CarCard from "../../components/cars/CarCard/CarCard";
import SkeletonCard from "../../components/cars/SkeletonCard/SkeletonCard";
import ErrorState from "../../components/common/ErrorState/ErrorState";
import { LogoMark } from "../../components/brand/Logo";
import { useAuth } from "../../hooks/useAuth";
import { useCars } from "../../hooks/useCars";
import { useFavorites } from "../../hooks/useFavorites";
import { useLoginPrompt } from "../../hooks/useLoginPrompt";
import { buildPath, ROUTES } from "../../constants/routePaths";
import { AUTH_REASON, AUTH_REASON_TEXT } from "../../constants/authReasons";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { CAR_STATUS } from "../../constants/carStatus";
import { ANY, CAR_TYPE_OPTIONS, FILTER_PARAM, PICKUP_AREAS, SLOW_LOADING_MS } from "../../constants/carFilters";
import styles from "./HomePage.module.css";

const FEATURED_COUNT = 3;

const STEPS = [
  { Icon: FiSearch, title: "Find", text: "Search by area, type and price." },
  { Icon: FiMessageCircle, title: "Message", text: "Ask the owner about dates and pickup." },
  { Icon: FiKey, title: "Go", text: "Meet, get the keys and hit the road." },
];

const PERKS = ["Local owners", "Chat in the app", "Pickup near you"];

const browseUrl = (params) => `${ROUTES.BROWSE}?${new URLSearchParams(params)}`;

export default function HomePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, loading: authLoading } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { cars, status, retry, attempt } = useCars();
  const { favoriteIds, toggleFavorite } = useFavorites();
  const [query, setQuery] = useState("");
  const [area, setArea] = useState(ANY);

  const featured = useMemo(
    () => cars.filter((c) => c.status === CAR_STATUS.AVAILABLE).slice(0, FEATURED_COUNT),
    [cars]
  );

  const handleSearch = (e) => {
    e.preventDefault();
    const params = {};
    if (query.trim()) params[FILTER_PARAM.QUERY] = query.trim();
    if (area) params[FILTER_PARAM.AREA] = area;
    navigate(browseUrl(params));
  };

  const handleFavorite = (carId) => {
    if (authLoading) return;
    if (!isLoggedIn) {
      navigate(ROUTES.LOGIN, {
        state: {
          from: location,
          reason: AUTH_REASON.SAVE,
          message: AUTH_REASON_TEXT[AUTH_REASON.SAVE],
        },
      });
      return;
    }
    toggleFavorite(carId);
  };

  const guarded = (message) => (e) => {
    if (!requireLogin(message)) e.preventDefault();
  };

  // "Still loading…" if listings take more than a few seconds
  const [slowAttempt, setSlowAttempt] = useState(null);
  useEffect(() => {
    if (status !== LOAD_STATUS.LOADING) return undefined;
    const timer = setTimeout(() => setSlowAttempt(attempt), SLOW_LOADING_MS);
    return () => clearTimeout(timer);
  }, [status, attempt]);

  const loading = status === LOAD_STATUS.LOADING;
  const slow = loading && slowAttempt === attempt;
  const failed = status === LOAD_STATUS.ERROR;
  const showFeatured = loading || (status === LOAD_STATUS.READY && featured.length > 0);

  return (
    <main className={styles.page}>
      {/* ---------- Hero: one full screen ---------- */}
      <section className={styles.hero}>
        <div className={styles.heroInner}>
          <div className={styles.heroCopy}>
            <p className={`${styles.eyebrow} ${styles.rise}`} style={{ "--i": 0 }}>
              <span className={styles.dot} /> Peer-to-peer car rental in Cebu
            </p>
            <h1 className={`${styles.title} ${styles.rise}`} style={{ "--i": 1 }}>
              Skip the counter.
              <span className={styles.titleAccent}>
                Borrow a car from a neighbor.
                <svg className={styles.underline} viewBox="0 0 300 12" preserveAspectRatio="none" aria-hidden="true">
                  <path d="M2 6c12-8 24-8 36 0s24 8 36 0 24-8 36 0 24 8 36 0 24-8 36 0 24 8 36 0 24-8 36 0 24 8 36 0" />
                </svg>
              </span>
            </h1>
            <p className={`${styles.lead} ${styles.rise}`} style={{ "--i": 2 }}>
              Browse real listings from car owners nearby, message them, and pick up your keys.
            </p>

            <form className={`${styles.search} ${styles.rise}`} style={{ "--i": 3 }} onSubmit={handleSearch}>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>What are you after?</span>
                <span className={styles.inputWrap}>
                  <FiSearch aria-hidden="true" />
                  <input
                    type="search"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Fortuner, van, automatic…"
                  />
                </span>
              </label>
              <label className={styles.field}>
                <span className={styles.fieldLabel}>Pickup area</span>
                <span className={styles.inputWrap}>
                  <FiMapPin aria-hidden="true" />
                  <select value={area} onChange={(e) => setArea(e.target.value)}>
                    <option value={ANY}>Anywhere in Cebu</option>
                    {PICKUP_AREAS.map((a) => (
                      <option key={a.value} value={a.value}>
                        {a.label}
                      </option>
                    ))}
                  </select>
                </span>
              </label>
              <Button type="submit" className={styles.searchBtn}>
                Find cars
              </Button>
            </form>

            <div className={`${styles.quick} ${styles.rise}`} style={{ "--i": 4 }}>
              <span className={styles.quickLabel}>Popular</span>
              {CAR_TYPE_OPTIONS.map((t) => (
                <Link key={t.value} to={browseUrl({ [FILTER_PARAM.TYPE]: t.value })} className={styles.pill}>
                  {t.label}
                </Link>
              ))}
            </div>

            <ul className={`${styles.perks} ${styles.rise}`} style={{ "--i": 5 }}>
              {PERKS.map((perk) => (
                <li key={perk}>
                  <FiCheckCircle aria-hidden="true" /> {perk}
                </li>
              ))}
            </ul>
          </div>

          <div className={`${styles.heroArt} ${styles.rise}`} style={{ "--i": 2 }}>
            <HeroArt />
          </div>
        </div>

        <div className={styles.ribbon} aria-hidden="true">
          <div className={styles.ribbonTrack}>
            {[0, 1].map((n) => (
              <div className={styles.ribbonGroup} key={n}>
                {[...CAR_TYPE_OPTIONS.map((t) => t.label), ...PICKUP_AREAS.slice(0, 4).map((a) => a.label)].map(
                  (label) => (
                    <span key={label} className={styles.ribbonItem}>
                      {label}
                      <LogoMark size={22} />
                    </span>
                  )
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------- Bento: everything at a glance ---------- */}
      <section className={styles.bento} aria-label="Explore CaRent">
        <article className={`${styles.tile} ${styles.tileSteps}`}>
          <div className={styles.tileHead}>
            <h2 className={styles.tileTitle}>How it works</h2>
            <Link to={ROUTES.BROWSE} className={styles.viewAll}>
              Start browsing <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          <ol className={styles.steps}>
            {STEPS.map(({ Icon, title, text }, i) => (
              <li key={title} className={styles.step}>
                <span className={styles.stepIcon}>
                  <Icon size={22} aria-hidden="true" />
                  <span className={styles.stepNum}>{i + 1}</span>
                </span>
                <h3 className={styles.h3}>{title}</h3>
                <p className={styles.text}>{text}</p>
              </li>
            ))}
          </ol>
        </article>

        <article className={`${styles.tile} ${styles.tileHost}`}>
          <div className={styles.hostMark} aria-hidden="true">
            <LogoMark size={96} />
          </div>
          <p className={styles.kickerLight}>For car owners</p>
          <h2 className={styles.hostTitle}>Your car is parked. Let it work for you.</h2>
          <p className={styles.hostText}>List it in minutes, set your price, chat with renters.</p>
          <Button to={ROUTES.CREATE_LISTING} onClick={guarded("Log in to list your car.")}>
            <FiPlusCircle aria-hidden="true" /> List your car
          </Button>
        </article>

        <article className={`${styles.tile} ${styles.tileTypes}`}>
          <h2 className={styles.tileTitle}>Pick your ride</h2>
          <ul className={styles.types}>
            {CAR_TYPE_OPTIONS.map((t) => (
              <li key={t.value}>
                <Link to={browseUrl({ [FILTER_PARAM.TYPE]: t.value })} className={styles.typeTile}>
                  <span className={styles.typeName}>{t.label}</span>
                  <FiArrowRight aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </article>

        <article className={`${styles.tile} ${styles.tileCars}`}>
          <div className={styles.tileHead}>
            <h2 className={styles.tileTitle}>Available right now</h2>
            <Link to={ROUTES.BROWSE} className={styles.viewAll}>
              See all cars <FiArrowRight aria-hidden="true" />
            </Link>
          </div>
          {slow && (
            <p className={styles.slow} role="status">
              Still loading… this is taking longer than usual.{" "}
              <button type="button" className={styles.retry} onClick={retry}>
                Try again
              </button>
            </p>
          )}
          {failed ? (
            <ErrorState onRetry={retry} message="Couldn't load listings right now. Check your connection and try again." />
          ) : showFeatured ? (
            <ul className={styles.cars} aria-busy={loading || undefined}>
              {loading
                ? Array.from({ length: FEATURED_COUNT }, (_, i) => (
                    <li key={i}>
                      <SkeletonCard />
                    </li>
                  ))
                : featured.map((car) => (
                    <li key={car.id}>
                      <CarCard
                        car={car}
                        detailPath={buildPath.listing(car.id)}
                        isFavorite={favoriteIds.has(car.id)}
                        onFavorite={handleFavorite}
                      />
                    </li>
                  ))}
            </ul>
          ) : (
            <p className={styles.text}>New listings land here. Be the first to list a car.</p>
          )}
        </article>

        <article className={`${styles.tile} ${styles.tileAreas}`}>
          <h2 className={styles.tileTitle}>Pick up where it suits you</h2>
          <p className={styles.areasText}>
            Owners list a pickup area, so you can start your search near work, home or the airport.
          </p>
          <ul className={styles.areas}>
            {PICKUP_AREAS.filter((a) => a.value !== "other").map((a) => (
              <li key={a.value}>
                <Link to={browseUrl({ [FILTER_PARAM.AREA]: a.value })} className={styles.area}>
                  <FiMapPin aria-hidden="true" /> {a.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link to={ROUTES.BROWSE} className={`${styles.viewAll} ${styles.areasAll}`}>
            Search every area <FiArrowRight aria-hidden="true" />
          </Link>
        </article>

        <article className={`${styles.tile} ${styles.tileSaved}`}>
          <FiHeart className={styles.heart} aria-hidden="true" />
          <h2 className={styles.savedTitle}>Keep the ones you like</h2>
          <p className={styles.savedText}>Save cars, then message owners from your inbox.</p>
          <div className={styles.savedLinks}>
            <Link to={ROUTES.SAVED} className={styles.savedLink} onClick={guarded("Log in to see your saved cars.")}>
              Saved cars
            </Link>
            <Link to={ROUTES.INBOX} className={styles.savedLink} onClick={guarded("Log in to view your messages.")}>
              Inbox
            </Link>
          </div>
        </article>
      </section>
    </main>
  );
}
