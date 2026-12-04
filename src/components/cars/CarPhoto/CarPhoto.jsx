import { useState } from "react";
import { useImageLoaded } from "../../../hooks/useImageLoaded";
import { MdDirectionsCar } from "react-icons/md";
import styles from "./CarPhoto.module.css";

// The big photo on the detail page. Shows a car icon if there is no photo
// or the link is broken.
// priority: true for the main photo of a page (the listing page), so the browser fetches it first.
export default function CarPhoto({ src, alt, priority = false }) {
  const [failedSrc, setFailedSrc] = useState(null);
  const showImage = src && failedSrc !== src;
  const { loaded, imageProps } = useImageLoaded(src);

  return (
    <div className={`${styles.frame} ${showImage && !loaded ? "photo-loading" : ""}`}>
      {showImage ? (
        <img
          {...imageProps}
          className={`${styles.image} photo-fade ${loaded ? "is-loaded" : ""}`}
          src={src}
          alt={alt}
          fetchPriority={priority ? "high" : undefined}
          onError={() => setFailedSrc(src)}
        />
      ) : (
        <div
          className={styles.placeholder}
          role="img"
          aria-label="No photo available"
        >
          <MdDirectionsCar size={72} aria-hidden="true" />
        </div>
      )}
    </div>
  );
}
