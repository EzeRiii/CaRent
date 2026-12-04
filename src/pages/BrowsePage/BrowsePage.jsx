import { useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import SearchBar from "../../components/cars/SearchBar/SearchBar";
import FilterBar from "../../components/cars/FilterBar/FilterBar";
import ResultsHeader from "../../components/cars/ResultsHeader/ResultsHeader";
import CarGrid from "../../components/cars/CarGrid/CarGrid";
import Pagination from "../../components/common/Pagination/Pagination";
import Toast from "../../components/common/Toast/Toast";
import { useAuth } from "../../hooks/useAuth";
import { useCars } from "../../hooks/useCars";
import { useCarFilters } from "../../hooks/useCarFilters";
import { useFavorites } from "../../hooks/useFavorites";
import { useScrollProgress } from "../../hooks/useScrollProgress";
import { filterCars, sortCars } from "../../utils/filterCars";
import { paginate } from "../../utils/pagination";
import { buildPath, ROUTES } from "../../constants/routePaths";
import { AUTH_REASON, AUTH_REASON_TEXT } from "../../constants/authReasons";
import { LOAD_STATUS } from "../../constants/loadStatus";
import {
  ANY,
  DEFAULT_CITY,
  OTHER_AREA,
  PAGE_SIZE,
  PICKUP_AREAS,
  SEARCH_DEBOUNCE_MS,
  SLOW_LOADING_MS,
} from "../../constants/carFilters";
import styles from "./BrowsePage.module.css";
function headingFor(area) {
  if (area === ANY) return `Cars in ${DEFAULT_CITY}`;
  if (area === OTHER_AREA) return "Cars in other areas";
  return `Cars near ${PICKUP_AREAS.find((a) => a.value === area).label}`;
}

export default function BrowsePage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { isLoggedIn, loading: authLoading } = useAuth();
  const { cars, status, retry, attempt } = useCars();
  const {
    filters,
    page: requestedPage,
    setPage,
    hasActiveFilters,
    setQuery,
    setArea,
    setTypes,
    setPrice,
    setTransmission,
    setAvailableOnly,
    setSort,
    clearFilters,
  } = useCarFilters();
  const {
    favoriteIds,
    toggleFavorite,
    error: favoriteError,
    clearError,
  } = useFavorites();
  const headingRef = useRef(null);
  const pageRef = useRef(null);
  useScrollProgress(pageRef);

  // Search box text. Typing updates the URL after a short pause;
  // Enter or the Search button applies it right away.
  const [searchText, setSearchText] = useState(filters.query);
  const [syncedQuery, setSyncedQuery] = useState(filters.query);
  if (filters.query !== syncedQuery) {
    // The URL changed from outside (Back button, shared link): show its value
    setSyncedQuery(filters.query);
    if (filters.query !== searchText.trim()) setSearchText(filters.query);
  }

  useEffect(() => {
    if (searchText.trim() === filters.query) return undefined;
    const timer = setTimeout(
      () => setQuery(searchText, { replace: true }),
      SEARCH_DEBOUNCE_MS,
    );
    return () => clearTimeout(timer);
  }, [searchText, filters.query, setQuery]);

  const handleSearchChange = (name, value) => {
    if (name === "query") setSearchText(value);
    else setArea(value);
  };

  const handleSearchSubmit = () => {
    setQuery(searchText);
    headingRef.current?.focus();
  };

  const filterSetters = {
    types: setTypes,
    price: setPrice,
    transmission: setTransmission,
    availableOnly: setAvailableOnly,
    sort: setSort,
  };
  const handleFilterChange = (name, value) => filterSetters[name](value);

  // Results
  const results = useMemo(
    () => sortCars(filterCars(cars, filters), filters.sort),
    [cars, filters],
  );

  // 12 cars a page. The page is in the URL (?page=2), and goes back to 1 whenever search,
  // filters or sort change.
  const { items: visibleCars, page, pageCount, from, to } = paginate(results, requestedPage, PAGE_SIZE);

  // Show the new page from its top: scroll up to the results heading (below the sticky
  // navbar) and move focus there, so keyboard and screen reader users start at the top too.
  const goToPage = (next) => {
    setPage(next);
    const heading = headingRef.current;
    if (!heading) return;
    const navbar = document.querySelector(".navbar")?.offsetHeight ?? 0;
    const top = heading.getBoundingClientRect().top + window.scrollY - navbar - 16;
    window.scrollTo({ top: Math.max(0, top) });
    heading.focus({ preventScroll: true });
  };

  // "Still loading…" after 10 seconds
  const [slowAttempt, setSlowAttempt] = useState(null);
  useEffect(() => {
    if (status !== LOAD_STATUS.LOADING) return undefined;
    const timer = setTimeout(() => setSlowAttempt(attempt), SLOW_LOADING_MS);
    return () => clearTimeout(timer);
  }, [status, attempt]);
  const showSlowNotice =
    status === LOAD_STATUS.LOADING && slowAttempt === attempt;

  // Guests go to Login, then come back here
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

  const isReady = status === LOAD_STATUS.READY;

  return (
    <main ref={pageRef} className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.intro}>
          <p className={styles.eyebrow}>
            <span className={styles.dot} /> Peer-to-peer car rental in Cebu
          </p>
          <p className={styles.lede}>
            Find the right car, <span className={styles.ledeAccent}>near you.</span>
          </p>
        </div>

        {/* One panel: search and filters belong together */}
        <section className={styles.panel} aria-label="Search and filters">
          <SearchBar
            value={{ query: searchText, area: filters.area }}
            onChange={handleSearchChange}
            onSubmit={handleSearchSubmit}
          />

          <div className={styles.filters}>
            <FilterBar
              filters={filters}
              onChange={handleFilterChange}
              onClear={clearFilters}
              showClear={hasActiveFilters}
            />
          </div>
        </section>

        <section className={styles.results} aria-labelledby="results-heading">
          <ResultsHeader
            ref={headingRef}
            id="results-heading"
            heading={headingFor(filters.area)}
            count={isReady ? results.length : null}
            slowNotice={showSlowNotice}
          />

          <CarGrid
            cars={visibleCars}
            status={status}
            emptyVariant={cars.length === 0 ? "no-listings" : "no-results"}
            city={DEFAULT_CITY}
            favoriteIds={favoriteIds}
            onFavorite={handleFavorite}
            onClear={clearFilters}
            onRetry={retry}
            getDetailPath={buildPath.listing}
            createListingPath={ROUTES.CREATE_LISTING}
          />

          {isReady && pageCount > 1 && (
            <div className={styles.more}>
              <Pagination page={page} pageCount={pageCount} onChange={goToPage} label="Car results" />
              <p className={styles.moreText}>
                Showing {from}–{to} of {results.length} cars
              </p>
            </div>
          )}
        </section>
      </div>

      <Toast message={favoriteError} onDismiss={clearError} />
    </main>
  );
}
