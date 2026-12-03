import { LogoMark } from "../../components/brand/Logo";
import Button from "../../components/common/Button/Button";
import { ROUTES } from "../../constants/routePaths";
import styles from "./NotFoundPage.module.css";

export default function NotFoundPage() {
  return (
    <main className={styles.page}>
      <div className={styles.card}>
        <div className={styles.mark} aria-hidden="true">
          <LogoMark size={88} />
        </div>
        <p className={styles.code}>404</p>
        <h1 className={styles.title}>This road doesn’t go anywhere</h1>
        <p className={styles.text}>
          The page you were looking for has moved or never existed. Head back and keep driving.
        </p>
        <div className={styles.actions}>
          <Button to={ROUTES.HOME}>Back to home</Button>
          <Button to={ROUTES.BROWSE} variant="secondary">
            Browse cars
          </Button>
        </div>
      </div>
    </main>
  );
}
