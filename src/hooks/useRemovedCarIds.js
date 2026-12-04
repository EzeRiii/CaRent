import { useEffect, useState } from "react";
import { getCarById } from "../services/carService";

const EMPTY = new Set();

// Which of these listings have been deleted. Only a listing that's confirmed gone counts:
// one that fails to load (e.g. no connection) is not treated as removed.
export function useRemovedCarIds(carIds) {
  const key = [...new Set(carIds)].sort().join(",");
  const [result, setResult] = useState({ key: "", removed: EMPTY });

  useEffect(() => {
    if (!key) return;
    let ignore = false;
    const ids = key.split(",");
    Promise.all(ids.map((id) => getCarById(id).then((car) => (car ? null : id), () => null))).then(
      (gone) => {
        if (!ignore) setResult({ key, removed: new Set(gone.filter(Boolean)) });
      },
    );
    return () => {
      ignore = true;
    };
  }, [key]);

  return result.key === key ? result.removed : EMPTY;
}
