import { useEffect, useState } from "react";
import { getCarById } from "../services/carService";

const EMPTY = {};

// The current version of each listing in carIds, by id: { [carId]: car }.
// A listing that can't be loaded (deleted, or a network problem) is simply missing.
export function useLiveCars(carIds) {
  const key = [...new Set(carIds)].sort().join(",");
  const [cars, setCars] = useState(EMPTY);

  useEffect(() => {
    if (!key) return;
    let ignore = false;
    const ids = key.split(",");
    Promise.all(ids.map((id) => getCarById(id).catch(() => null))).then((list) => {
      if (ignore) return;
      setCars(Object.fromEntries(ids.map((id, i) => [id, list[i]]).filter(([, car]) => car)));
    });
    return () => {
      ignore = true;
    };
  }, [key]);

  return cars;
}
