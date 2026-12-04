// "Reduce animations" is a choice made on this device (Settings, Appearance). It is kept in
// localStorage and applied as data-motion="reduce" on <html>, which global.css reads. A device
// that already asks for reduced motion is honoured separately by the stylesheets.
const KEY = "carent:reduce-motion";

export function getReduceMotion() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false; // storage blocked: treat as off
  }
}

export function applyMotionPreference() {
  const root = document.documentElement;
  if (getReduceMotion()) root.dataset.motion = "reduce";
  else delete root.dataset.motion;
}

export function setReduceMotion(on) {
  try {
    if (on) localStorage.setItem(KEY, "1");
    else localStorage.removeItem(KEY);
  } catch {
    // storage blocked: the choice lasts until the page is closed
  }
  const root = document.documentElement;
  if (on) root.dataset.motion = "reduce";
  else delete root.dataset.motion;
}

// True when the device itself asks websites to reduce motion
export function deviceReducesMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

export const motionIsReduced = () => deviceReducesMotion() || getReduceMotion();
