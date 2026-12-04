import { useEffect, useState } from "react";
import { getPublicProfile } from "../services/userService";

// Public profiles shared across the app (chat list, chat windows, panels), so the same
// person isn't loaded again by every component. Refreshed when older than a minute, so a
// new name or photo shows up without a reload.
const FRESH_MS = 60 * 1000;
const cache = new Map(); // uid -> { profile, at }
const inFlight = new Map(); // uid -> Promise

function load(uid) {
  if (inFlight.has(uid)) return inFlight.get(uid);
  const request = getPublicProfile(uid)
    .then((profile) => {
      cache.set(uid, { profile, at: Date.now() });
      return profile;
    })
    .catch(() => cache.get(uid)?.profile ?? null) // keep what we had if it fails
    .finally(() => inFlight.delete(uid));
  inFlight.set(uid, request);
  return request;
}

const fromCache = (uids) =>
  Object.fromEntries(uids.filter((uid) => cache.has(uid)).map((uid) => [uid, cache.get(uid).profile]));

// { [uid]: profile } for these people. A uid is missing until its profile has loaded;
// a person without a profile document maps to null.
export function usePublicProfiles(uids) {
  const key = [...new Set(uids.filter(Boolean))].sort().join(",");
  const [state, setState] = useState(() => ({ key, profiles: fromCache(key ? key.split(",") : []) }));

  useEffect(() => {
    if (!key) return undefined;
    const ids = key.split(",");
    let ignore = false;
    const stale = ids.filter((uid) => !cache.has(uid) || Date.now() - cache.get(uid).at > FRESH_MS);
    if (stale.length === 0) return undefined;
    Promise.all(stale.map(load)).then(() => {
      if (!ignore) setState({ key, profiles: fromCache(ids) });
    });
    return () => {
      ignore = true;
    };
  }, [key]);

  return state.key === key ? state.profiles : fromCache(key ? key.split(",") : []);
}

// One person's public profile (undefined while loading, null if they have none)
export function usePublicProfile(uid) {
  return usePublicProfiles(uid ? [uid] : [])[uid];
}
