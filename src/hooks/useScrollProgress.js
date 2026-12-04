import { useEffect } from "react";
import { motionIsReduced } from "../utils/motionPreference";

// Writes how far the page is scrolled (0 at the top, 1 at the bottom) to a CSS
// variable on the element, so a background gradient can drift as people scroll.
// Does nothing when motion is reduced; the CSS fallback value is used instead.
export function useScrollProgress(ref, variable = "--scroll") {
  useEffect(() => {
    const node = ref.current;
    if (!node || motionIsReduced()) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? Math.min(1, Math.max(0, window.scrollY / max)) : 0;
      node.style.setProperty(variable, progress.toFixed(3));
    };
    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [ref, variable]);
}
