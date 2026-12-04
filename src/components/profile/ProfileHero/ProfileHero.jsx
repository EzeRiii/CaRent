import { useState } from "react";
import { Link } from "react-router-dom";
import { MdPhotoCamera } from "react-icons/md";
import Avatar from "../Avatar/Avatar";
import styles from "./ProfileHero.module.css";

// A long bio shows one line with "…more" until opened
const SHORT_BIO_CHARS = 90;

// The top of a public profile: a big round photo, then the name, one line of details,
// the bio and the actions.
//   name       shown as the heading
//   photoUrl   profile photo, or "" for initials
//   details    short facts for the line under the name (falsy ones are skipped)
//   bio        the person's bio, or a node shown in its place (e.g. a hint), or nothing
//   badge      optional short label next to the name, e.g. "Top owner"
//   photoEditPath  where the camera button on the photo goes (omit to hide it)
//   children   actions under the details (buttons or links)
export default function ProfileHero({ name, photoUrl = "", details = [], bio, badge, photoEditPath, children }) {
  const [bioOpen, setBioOpen] = useState(false);
  const facts = details.filter(Boolean);
  const longBio = typeof bio === "string" && (bio.length > SHORT_BIO_CHARS || bio.includes("\n"));

  return (
    <header className={styles.hero}>
      <div className={styles.avatarWrap}>
        <Avatar name={name} src={photoUrl} className={styles.avatar} />
        {photoEditPath && (
          <Link to={photoEditPath} className={styles.photoButton} aria-label="Change profile photo">
            <MdPhotoCamera size={18} aria-hidden="true" />
          </Link>
        )}
      </div>
      <div className={styles.text}>
        <div className={styles.titleRow}>
          <h1 className={styles.name}>{name}</h1>
          {badge && <span className={styles.badge}>{badge}</span>}
        </div>

        {facts.length > 0 && (
          <ul className={styles.details}>
            {facts.map((fact, i) => (
              <li key={i}>{fact}</li>
            ))}
          </ul>
        )}

        {bio && (
          <div className={styles.bioRow}>
            <p className={`${styles.bio} ${longBio && !bioOpen ? styles.clamped : ""}`}>{bio}</p>
            {longBio && (
              <button
                type="button"
                className={styles.more}
                aria-expanded={bioOpen}
                onClick={() => setBioOpen((open) => !open)}
              >
                {bioOpen ? "Show less" : "…more"}
              </button>
            )}
          </div>
        )}

        {children && <div className={styles.actions}>{children}</div>}
      </div>
    </header>
  );
}
