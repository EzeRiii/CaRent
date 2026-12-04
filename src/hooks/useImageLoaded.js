import { useCallback, useState } from "react";

// Whether a photo has finished downloading, so it can show a shimmer until then and fade in.
// Keyed on src, so a new photo starts loading again. Photos already in the browser cache
// count as loaded straight away (no flash).
export function useImageLoaded(src) {
  const [loadedSrc, setLoadedSrc] = useState(null);

  const ref = useCallback(
    (img) => {
      if (img?.complete && img.naturalWidth > 0) setLoadedSrc(src);
    },
    [src],
  );

  return {
    loaded: Boolean(src) && loadedSrc === src,
    imageProps: { ref, onLoad: () => setLoadedSrc(src) },
  };
}
