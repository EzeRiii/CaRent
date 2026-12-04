import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Button from "../../components/common/Button/Button";
import FormField from "../../components/common/FormField/FormField";
import SettingToggle from "../../components/common/SettingToggle/SettingToggle";
import Toast from "../../components/common/Toast/Toast";
import { useAuth } from "../../hooks/useAuth";
import { ROUTES } from "../../constants/routePaths";
import { normalizeChatPrivacy } from "../../utils/chatHelpers";
import { deviceReducesMotion, getReduceMotion, setReduceMotion } from "../../utils/motionPreference";
import { validateChangePasswordForm } from "../../utils/validators";
import styles from "./SettingsPage.module.css";

const EMPTY_PASSWORDS = { current: "", next: "", confirm: "" };

function AccountSection({ user, onLogout }) {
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
    <section className={styles.card} aria-labelledby="account-heading">
      <h2 id="account-heading" className={styles.heading}>
        Account
      </h2>

      <dl className={styles.facts}>
        <div>
          <dt>Name</dt>
          <dd>{user.name || "Not set"}</dd>
        </div>
        <div>
          <dt>Email</dt>
          <dd>{user.email}</dd>
        </div>
      </dl>
      <Button variant="secondary" to={ROUTES.EDIT_PROFILE} className={styles.inline}>
        Edit profile
      </Button>

      <form className={styles.form} onSubmit={handleSubmit} noValidate>
        <h3 className={styles.subheading}>Change password</h3>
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
        <Button type="submit" loading={busy} className={styles.inline}>
          Change password
        </Button>
      </form>

      <div className={styles.logout}>
        <Button variant="secondary" onClick={onLogout}>
          Log out
        </Button>
      </div>
    </section>
  );
}

function AppearanceSection() {
  const [reduce, setReduce] = useState(getReduceMotion);
  const deviceReduces = deviceReducesMotion();

  return (
    <section className={styles.card} aria-labelledby="appearance-heading">
      <h2 id="appearance-heading" className={styles.heading}>
        Appearance
      </h2>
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
    </section>
  );
}

function ChatPrivacySection({ onError }) {
  const { user, updateChatPrivacy } = useAuth();
  const privacy = normalizeChatPrivacy(user.chat_privacy);
  const [saving, setSaving] = useState(false);

  const save = async (patch) => {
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
    <section className={styles.card} aria-labelledby="privacy-heading">
      <h2 id="privacy-heading" className={styles.heading}>
        Chat privacy
      </h2>
      <p className={styles.intro}>
        These work both ways: if you turn one off, you stop seeing it from other people too.
      </p>
      <SettingToggle
        label="Show when I've read messages"
        description={'The "Seen" label under messages you send, and under theirs.'}
        checked={privacy.show_seen}
        disabled={saving}
        onChange={(on) => save({ show_seen: on })}
      />
      <SettingToggle
        label="Show when I'm typing"
        description={'The "is typing…" line while you or the other person writes a message.'}
        checked={privacy.show_typing}
        disabled={saving}
        onChange={(on) => save({ show_typing: on })}
      />
    </section>
  );
}

export default function SettingsPage() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [toast, setToast] = useState("");

  const handleLogout = async () => {
    await logout();
    navigate(ROUTES.HOME);
  };

  return (
    <main className={styles.page}>
      <div className={styles.inner}>
        <header>
          <h1 className={styles.title}>Settings</h1>
          <p className={styles.subtitle}>Your account and how CaRent works for you.</p>
        </header>

        <AccountSection user={user} onLogout={handleLogout} />
        <AppearanceSection />
        <ChatPrivacySection onError={setToast} />
      </div>

      <Toast message={toast} onDismiss={() => setToast("")} />
    </main>
  );
}
