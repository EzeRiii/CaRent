import styles from "./HeroArt.module.css";

// Decorative scene: a car cruising along a road under a mustard sun.
// Everything is CSS-animated and paused for reduced motion.
export default function HeroArt() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.sun} />
      <svg className={styles.waves} viewBox="0 0 600 80" fill="none">
        <path d="M0 20c50-24 100-24 150 0s100 24 150 0 100-24 150 0 100 24 150 0" />
        <path d="M0 48c50-24 100-24 150 0s100 24 150 0 100-24 150 0 100 24 150 0" />
      </svg>

      <svg className={styles.art} viewBox="0 0 560 360" fill="none">
        <g className={styles.skyline}>
          <rect x="30" y="170" width="46" height="110" rx="6" />
          <rect x="84" y="130" width="38" height="150" rx="6" />
          <rect x="130" y="190" width="52" height="90" rx="6" />
          <rect x="410" y="150" width="44" height="130" rx="6" />
          <rect x="462" y="190" width="56" height="90" rx="6" />
        </g>

        <rect x="0" y="282" width="560" height="52" rx="10" fill="var(--color-ink)" />
        <line className={styles.dashes} x1="-40" y1="308" x2="600" y2="308" />

        <g className={styles.car}>
          <ellipse cx="280" cy="286" rx="190" ry="9" fill="var(--color-ink)" opacity=".25" />
          <path
            d="M70 262v-34q0-16 18-21l72-10 46-48q9-10 24-10h118q15 0 25 10l46 48 48 10q24 6 24 30v25z"
            fill="var(--color-crimson)"
          />
          <path d="M214 158h26v40h-90z" fill="var(--color-ink)" />
          <path d="M254 158h104l36 40H254z" fill="var(--color-ink)" />
          <path d="M214 158h26v40" fill="none" stroke="var(--color-cream)" strokeOpacity=".35" strokeWidth="3" />
          <rect x="470" y="218" width="26" height="14" rx="7" fill="var(--color-primary)" />
          <rect x="68" y="222" width="16" height="12" rx="6" fill="var(--color-text)" />
          <path d="M96 244h300" stroke="var(--color-text)" strokeWidth="4" strokeLinecap="round" opacity=".7" />
          <g className={styles.wheel} style={{ transformOrigin: "160px 268px" }}>
            <circle cx="160" cy="268" r="34" fill="var(--color-ink)" />
            <circle cx="160" cy="268" r="17" fill="var(--color-primary)" />
            <path d="M160 254v28M146 268h28" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" />
          </g>
          <g className={styles.wheel} style={{ transformOrigin: "420px 268px" }}>
            <circle cx="420" cy="268" r="34" fill="var(--color-ink)" />
            <circle cx="420" cy="268" r="17" fill="var(--color-primary)" />
            <path d="M420 254v28M406 268h28" stroke="var(--color-ink)" strokeWidth="4" strokeLinecap="round" />
          </g>
        </g>

        <g className={styles.keyTag}>
          <path d="M60 78l-9 13h8l-4 11 13-15h-8z" fill="var(--color-text)" className={styles.bolt} />
          <rect x="92" y="40" width="64" height="64" rx="18" fill="var(--color-primary)" />
          <circle cx="116" cy="76" r="10" fill="var(--color-ink)" />
          <circle cx="116" cy="76" r="3.6" fill="var(--color-primary)" />
          <path d="M124 73h24v6h-3l-2 5-3-3-3 3-2-5h-4z" fill="var(--color-ink)" />
        </g>
      </svg>

      <span className={`${styles.chip} ${styles.chipOne}`}>Message the owner</span>
      <span className={`${styles.chip} ${styles.chipTwo}`}>Pick up nearby</span>
      <span className={`${styles.chip} ${styles.chipThree}`}>Save your favorites</span>

      <div className={styles.chat}>
        <span className={styles.bubbleIn}>Is this one available?</span>
        <span className={styles.bubbleOut}>Yes, let’s sort out pickup.</span>
      </div>
    </div>
  );
}
