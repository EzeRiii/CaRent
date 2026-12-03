import { Link } from "react-router-dom";
import Logo from "../brand/Logo";
import { ROUTES } from "../../constants/routePaths";
import styles from "./Footer.module.css";

export default function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.brand}>
          <Logo size={44} onDark />
          <p className={styles.tag}>Peer-to-peer car rental in Cebu. Borrow a car from a neighbor.</p>
        </div>

        <nav className={styles.links} aria-label="Footer">
          <Link to={ROUTES.HOME}>Home</Link>
          <Link to={ROUTES.BROWSE}>Browse cars</Link>
          <Link to={ROUTES.SAVED}>Saved</Link>
          <Link to={ROUTES.CREATE_LISTING}>List your car</Link>
        </nav>
      </div>

      <div className={styles.bottom}>
        <span>© {new Date().getFullYear()} CaRent. All rights reserved.</span>
        <svg className={styles.wave} viewBox="0 0 240 10" aria-hidden="true">
          <path d="M1 5c10-8 20-8 30 0s20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0 20-8 30 0 20 8 30 0" />
        </svg>
      </div>
    </footer>
  );
}
