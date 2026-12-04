import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button/Button";
import FormField from "../../components/common/FormField/FormField";
import SettingToggle from "../../components/common/SettingToggle/SettingToggle";
import Toast from "../../components/common/Toast/Toast";
import ProfileForm from "../../components/profile/ProfileForm/ProfileForm";
import VerificationCard from "../../components/settings/VerificationCard/VerificationCard";
import { useAuth } from "../../hooks/useAuth";
import { useVerification } from "../../hooks/useVerification";
import { ROUTES } from "../../constants/routePaths";
import { LOAD_STATUS } from "../../constants/loadStatus";
import { normalizeChatPrivacy } from "../../utils/chatHelpers";
import { deviceReducesMotion, getReduceMotion, setReduceMotion } from "../../utils/motionPreference";
import { verificationTodo } from "../../utils/verification";
import { validateChangePasswordForm } from "../../utils/validators";
import styles from "./SettingsPage.module.css";

const SECTIONS = [
  { id: "profile", label: "Profile" },
  { id: "verification", label: "Verification" },
  { id: "security", label: "Login & security" },
  { id: "preferences", label: "Preferences" },
];

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

// Which section is on screen, for the menu highlight
function useCurrentSection() {
  const [current, setCurrent] = useState(SECTIONS[0].id);

  useEffect(() => {
    if (typeof IntersectionObserver === "undefined") return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((entry) => entry.isIntersecting);
        if (visible.length > 0) setCurrent(visible[0].target.id);
      },
      { rootMargin: "-25% 0px -65% 0px" }, // the band a little below the navbar
    );
    SECTIONS.forEach(({ id }) => {
      const element = document.getElementById(id);
      if (element) observer.observe(element);
    });
    return () => observer.disconnect();
  }, []);

  return [current, setCurrent];
}

function Section({ id, title, description, children }) {
  return (
    <section id={id} className={styles.card} aria-labelledby={`${id}-heading`}>
      <header className={styles.cardHeader}>
        <h2 id={`${id}-heading`} className={styles.heading}>
          {title}
        </h2>
        {description && <p className={styles.description}>{description}</p>}
      </header>
      {children}
    </section>
  );
}

function SecuritySection({ onLogout }) {
  const { changePassword } = useAuth();
  const [values, setValues] = useState(EMPTY_PASSWORDS);
  const [submitted, setSubmitted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const errors = validateChangePasswordForm(values);
  const shown = (name) => (submitted ? (errors[name] ?? "") : "");
  const set = (name) => (e) => {
    setValues((current) => ({ ...current, [name]: e.target.value }));
    setDone(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    setError("");
    setDone(false);
    if (Object.keys(errors).length > 0) return;
    setBusy(true);
    try {
      await changePassword(values.current, values.next);
      setValues(EMPTY_PASSWORDS);
      setSubmitted(false);
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Section id="security" title="Login & security">
      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <h3 className={styles.subheading}>Change password</h3>
        <div className={styles.grid}>
          <FormField
            label="Current password"
            name="current"
            type="password"
            autoComplete="current-password"
            value={values.current}
            onChange={set("current")}
            error={shown("current")}
          />
          <FormField
            label="New password"
            name="next"
            type="password"
            autoComplete="new-password"
            value={values.next}
            onChange={set("next")}
            error={shown("next")}
          />
          <FormField
            label="Confirm new password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            value={values.confirm}
            onChange={set("confirm")}
            error={shown("confirm")}
          />
        </div>
        {error && (
          <p className={styles.error} role="alert">
            {error}
          </p>
        )}
        {done && (
          <p className={styles.success} role="status">
            Your password was changed.
          </p>
        )}
        <div className={styles.actions}>
          <Button type="submit" loading={busy}>
            Change password
          </Button>
        </div>
      </form>

      <div className={styles.logoutRow}>
        <div>
          <h3 className={styles.subheading}>Log out</h3>
          <p className={styles.description}>Sign out of CaRent on this device.</p>
        </div>
        <Button variant="secondary" onClick={onLogout}>
          Log out
        </Button>
      </div>
    </Section>
  );
}

function PreferencesSection({ onError }) {
  const { user, updateChatPrivacy } = useAuth();
  const privacy = normalizeChatPrivacy(user.chat_privacy);
  const [saving, setSaving] = useState(false);
  const [reduce, setReduce] = useState(getReduceMotion);
  const deviceReduces = deviceReducesMotion();

  const savePrivacy = async (patch) => {
    setSaving(true);
    try {
      await updateChatPrivacy({ ...privacy, ...patch });
    } catch (err) {
      onError(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Section id="preferences" title="Preferences">
      <div>
        <h3 className={styles.subheading}>Appearance</h3>
        <SettingToggle
          label="Reduce animations"
          description={
            deviceReduces
              ? "Your device is already set to reduce motion, so animations are off here too. This only adds to that."
              : "Turns off page movement and effects, such as the home page animation. Saved on this device."
          }
          checked={reduce}
          onChange={(on) => {
            setReduceMotion(on);
            setReduce(on);
          }}
        />
      </div>

      <div className={styles.group}>
        <h3 className={styles.subheading}>Chat privacy</h3>
        <p className={styles.description}>
          These work both ways: if you turn one off, you stop seeing it from other people too.
        </p>
        <SettingToggle
          label="Show when I've read messages"
          description={'The "Seen" label under messages you send, and under theirs.'}
          checked={privacy.show_seen}
          disabled={saving}
          onChange={(on) => savePrivacy({ show_seen: on })}
        />
        <SettingToggle
          label="Show when I'm typing"
          description={'The "is typing…" line while you or the other person writes a message.'}
          checked={privacy.show_typing}
          disabled={saving}
          onChange={(on) => savePrivacy({ show_typing: on })}
        />
      </div>
    </Section>
  );
}

export default function SettingsPage() {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const verification = useVerification();
  const [current, setCurrent] = useCurrentSection();
  const [toast, setToast] = useState("");
  const [profileSaved, setProfileSaved] = useState(false);

  const todo = verification.status === LOAD_STATUS.READY ? verificationTodo(verification.record) : 0;

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <h1 className={styles.title}>Settings</h1>

        <div className={styles.layout}>
          <nav className={styles.menu} aria-label="Settings sections">
            <ul>
              {SECTIONS.map(({ id, label }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    className={`${styles.menuLink} ${current === id ? styles.menuActive : ""}`}
                    aria-current={current === id ? "true" : undefined}
                    onClick={() => setCurrent(id)}
                  >
                    {label}
                    {id === "verification" && todo > 0 && (
                      <span className={styles.menuBadge} role="img" aria-label={`${todo} to do`}>
                        {todo}
                      </span>
                    )}
                  </a>
                </li>
              ))}
            </ul>
          </nav>

          <div className={styles.sections}>
            <Section id="profile" title="Profile" description="How you appear to owners and renters.">
              <ProfileForm onSaved={() => setProfileSaved(true)} />
            </Section>

            <Section id="verification" title="Verification">
              <VerificationCard {...verification} />
            </Section>

            <SecuritySection onLogout={handleLogout} />
            <PreferencesSection onError={setToast} />
          </div>
        </div>
      </div>

      <Toast
        message={toast || (profileSaved ? "Profile saved." : "")}
        onDismiss={() => {
          setToast("");
          setProfileSaved(false);
        }}
      />
    </main>
  );
}
