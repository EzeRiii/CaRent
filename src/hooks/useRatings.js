import { useCallback, useEffect, useState } from "react";
import { getRatings } from "../services/ratingService";
import { LOAD_STATUS } from "../constants/loadStatus";

const EMPTY = [];

export function useRatings(carId) {
  const [state, setState] = useState({ carId: null, ratings: EMPTY, error: false });
  const [version, setVersion] = useState(0);

  useEffect(() => {
    if (!carId) return;
    let cancelled = false;
    getRatings(carId)
      .then((ratings) => {
        if (!cancelled) setState({ carId, ratings, error: false });
      })
      .catch(() => {
        if (!cancelled) setState({ carId, ratings: EMPTY, error: true });
      });
    return () => {
      cancelled = true;
    };
  }, [carId, version]);

  // Reload the list (after rating, or after a failed load)
  const retry = useCallback(() => setVersion((v) => v + 1), []);

  const ready = Boolean(carId) && state.carId === carId;
  const ratings = ready ? state.ratings : EMPTY;
  const status = !ready
    ? LOAD_STATUS.LOADING
    : state.error
      ? LOAD_STATUS.ERROR
      : LOAD_STATUS.READY;

  return { ratings, status, retry };
}