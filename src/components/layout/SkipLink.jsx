import styles from "./SkipLink.module.css";

// First tab stop on every page: jumps keyboard users past the navbar.
export default function SkipLink() {
  const skip = (e) => {
    const main = document.querySelector("main");
    if (!main) return;
    e.preventDefault();
    main.setAttribute("tabindex", "-1");
    main.focus({ preventScroll: false });
  };

  return (
    <a href="#main" className={styles.skip} onClick={skip}>
      Skip to content
    </a>
  );
}
