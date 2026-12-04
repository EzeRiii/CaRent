import { useState } from "react";
import { getInitials } from "../../../utils/chatHelpers";
import styles from "./ChatAvatar.module.css";

// A round photo, or the person's initials if there is no photo or it fails to load.
export default function ChatAvatar({ name, size = 40, photoUrl = "" }) {
  const [failedUrl, setFailedUrl] = useState(null);
  const showPhoto = photoUrl && failedUrl !== photoUrl;

  return (
    <span
      className={styles.avatar}
      style={{ "--avatar-size": `${size}px` }}
      aria-hidden="true"
    >
      {showPhoto ? (
        <img
          className={styles.photo}
          src={photoUrl}
          alt=""
          loading="lazy"
          onError={() => setFailedUrl(photoUrl)}
        />
      ) : (
        getInitials(name)
      )}
    </span>
  );
}