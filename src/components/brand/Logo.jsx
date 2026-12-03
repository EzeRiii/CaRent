import styles from "./Logo.module.css";

// Charged-key mark: a key whose teeth zigzag like a current, plus the wordmark
// with a wave underneath. `onDark` swaps the wordmark colors for dark sections.
export function LogoMark({ size = 40, className = "" }) {
  return (
    <svg
      className={`${styles.mark} ${className}`}
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <rect className={styles.tile} width="64" height="64" rx="18" fill="var(--color-primary)" />
      <path
        className={styles.spark}
        d="M16 9l-5 7h4l-2 6 7-8h-4z"
        fill="var(--color-text)"
      />
      <g className={styles.key}>
        <circle cx="24" cy="35" r="10" fill="var(--color-ink)" />
        <circle cx="24" cy="35" r="3.6" fill="var(--color-primary)" />
        <path d="M32 32h24v6h-3l-2 5-3-3-3 3-2-5h-4l-1 0z" fill="var(--color-ink)" />
      </g>
    </svg>
  );
}

export default function Logo({ size = 40, wordmark = true, onDark = false, className = "" }) {
  return (
    <span className={`${styles.logo} ${onDark ? styles.onDark : ""} ${className}`}>
      <LogoMark size={size} />
      {wordmark && (
        <span className={styles.word} aria-hidden="true" style={{ fontSize: size * 0.7 }}>
          <span className={styles.ca}>Ca</span>
          <span className={styles.rent}>Rent</span>
          <svg className={styles.wave} viewBox="0 0 120 8" preserveAspectRatio="none" aria-hidden="true">
            <path d="M1 4c6-5 12-5 18 0s12 5 18 0 12-5 18 0 12 5 18 0 12-5 18 0 12 5 18 0" />
          </svg>
        </span>
      )}
      <span className={styles.srOnly}>CaRent</span>
    </span>
  );
}
