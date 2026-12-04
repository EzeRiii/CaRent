import { Link, useNavigate } from "react-router-dom";
import ProfileForm from "../../components/profile/ProfileForm/ProfileForm";
import { ROUTES } from "../../constants/routePaths";
import styles from "./EditProfilePage.module.css";

// The logged-in user edits their photo, name, city and bio, then goes back to My profile.
export default function EditProfilePage() {
  const navigate = useNavigate();

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <nav className={styles.breadcrumb} aria-label="Breadcrumb">
          <Link to={ROUTES.PROFILE} className={styles.crumbLink}>
            My profile
          </Link>
          <span aria-hidden="true">/</span>
          <span className={styles.crumbCurrent} aria-current="page">
            Edit profile
          </span>
        </nav>

        <h1 className={styles.title}>Edit profile</h1>

        <div className={styles.card}>
          <ProfileForm
            cancelTo={ROUTES.PROFILE}
            onSaved={() => navigate(ROUTES.PROFILE, { state: { notice: "Profile saved." } })}
          />
        </div>
      </div>
    </main>
  );
}
