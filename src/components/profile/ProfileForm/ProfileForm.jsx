import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MdErrorOutline } from "react-icons/md";
import Avatar from "../Avatar/Avatar";
import FormField from "../../common/FormField/FormField";
import Button from "../../common/Button/Button";
import Toast from "../../common/Toast/Toast";
import { useAuth } from "../../../hooks/useAuth";
import { useEditProfile } from "../../../hooks/useEditProfile";
import { DEFAULT_CITY } from "../../../constants/carFilters";
import {
  MAX_BIO_LENGTH,
  MAX_CITY_LENGTH,
  MAX_NAME_LENGTH,
  MAX_PHOTO_MB,
  PHOTO_TYPES,
  validateProfileForm,
  validateProfilePhoto,
} from "../../../utils/validators";
import styles from "./ProfileForm.module.css";

const fromUser = (user) => ({
  name: user.name ?? "",
  city: user.city ?? "",
  bio: user.bio ?? "",
  photo: null, // a newly picked File, uploaded on Save
  removePhoto: false,
});

// Photo, name, city and bio. Used on Settings and on the Edit profile page.
//   onSaved   called after a successful save
//   cancelTo  where Cancel goes; without it, Cancel puts the saved values back
export default function ProfileForm({ onSaved, cancelTo }) {
  const { user } = useAuth();
  const { save, submitting, error } = useEditProfile();
  const [values, setValues] = useState(() => fromUser(user));
  const fileInputRef = useRef(null);
  const [photoError, setPhotoError] = useState(""); // why the last picked file was turned down
  const clearPhotoError = useCallback(() => setPhotoError(""), []);
  const [touched, setTouched] = useState({});
  const [submitted, setSubmitted] = useState(false);

  const errors = validateProfileForm(values); // only fields with a problem appear
  const shown = (field) => (touched[field] || submitted ? (errors[field] ?? "") : "");

  const saved = fromUser(user);
  const dirty =
    values.photo !== null ||
    values.removePhoto ||
    ["name", "city", "bio"].some((field) => values[field] !== saved[field]);

  // A temporary address for previewing the picked file. Freed when it changes.
  const previewUrl = useMemo(
    () => (values.photo ? URL.createObjectURL(values.photo) : ""),
    [values.photo],
  );
  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
    };
  }, [previewUrl]);

  const savedPhoto = values.removePhoto ? "" : (user.photo_url ?? "");
  const shownPhoto = previewUrl || savedPhoto;

  const handlePickPhoto = (e) => {
    const picked = e.target.files?.[0];
    e.target.value = ""; // so choosing the same file again still counts
    if (!picked) return;
    const problem = validateProfilePhoto(picked); // a file that can't be used never replaces the photo
    if (problem) {
      setPhotoError(problem);
      return;
    }
    setPhotoError("");
    setValues((v) => ({ ...v, photo: picked, removePhoto: false }));
  };

  const handleRemovePhoto = () => {
    setPhotoError("");
    setValues((v) => ({ ...v, photo: null, removePhoto: true }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setValues((v) => ({ ...v, [name]: value }));
  };

  const handleBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  const handleReset = () => {
    setValues(fromUser(user));
    setTouched({});
    setSubmitted(false);
    setPhotoError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;
    const ok = await save({ ...values, photo_url: user.photo_url ?? "" });
    if (!ok) return;
    // The photo is uploaded now: the saved profile is the new starting point
    setValues((v) => ({ ...v, photo: null, removePhoto: false }));
    setTouched({});
    setSubmitted(false);
    onSaved?.();
  };

  let photoHint = `A clear photo of your face helps owners trust you. JPG, PNG or WebP, up to ${MAX_PHOTO_MB} MB.`;
  if (values.photo) photoHint = "New photo picked. It's saved when you click Save changes.";
  if (values.removePhoto && user.photo_url) photoHint = "Photo will be removed when you click Save changes.";

  return (
    <form className={styles.form} onSubmit={handleSubmit} noValidate>
      <div className={styles.photoRow}>
        <Avatar name={values.name || user.name} src={shownPhoto} className={styles.avatar} />
        <div className={styles.photoText}>
          <p className={styles.photoTitle}>Profile photo</p>
          <p id="profile-photo-hint" className={photoError ? styles.photoError : styles.photoHint}>
            {photoError || photoHint}
          </p>
        </div>
        <div className={styles.photoActions}>
          <input
            ref={fileInputRef}
            id="profile-photo"
            type="file"
            accept={PHOTO_TYPES.join(",")}
            className={styles.fileInput}
            onChange={handlePickPhoto}
            aria-describedby="profile-photo-hint"
            tabIndex={-1}
          />
          {shownPhoto && (
            <Button variant="secondary" onClick={handleRemovePhoto}>
              Remove
            </Button>
          )}
          <Button onClick={() => fileInputRef.current?.click()} aria-describedby="profile-photo-hint">
            {shownPhoto ? "Upload new" : "Upload photo"}
          </Button>
        </div>
      </div>

      <h3 className={styles.sectionTitle}>Personal information</h3>

      <div className={styles.grid}>
        <FormField
          label="Full name"
          name="name"
          value={values.name}
          onChange={handleChange}
          onBlur={handleBlur}
          error={shown("name")}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="name"
          required
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          value={user.email ?? ""}
          readOnly
          hint="Used to log in. It can't be changed here."
        />
        <FormField
          label="City"
          name="city"
          value={values.city}
          onChange={handleChange}
          onBlur={handleBlur}
          error={shown("city")}
          maxLength={MAX_CITY_LENGTH}
          placeholder={`e.g. ${DEFAULT_CITY}`}
          autoComplete="address-level2"
          optional
        />
      </div>

      <FormField
        as="textarea"
        label="Bio"
        name="bio"
        rows={3}
        value={values.bio}
        onChange={handleChange}
        onBlur={handleBlur}
        error={shown("bio")}
        hint={`${values.bio.trim().length}/${MAX_BIO_LENGTH} · Shown on your public profile.`}
        maxLength={MAX_BIO_LENGTH}
        placeholder="Tell owners and renters a bit about yourself."
        optional
      />

      {error && (
        <p className={styles.error} role="alert">
          <MdErrorOutline size={18} aria-hidden="true" />
          {error}
        </p>
      )}

      <div className={styles.actions}>
        {cancelTo ? (
          <Button variant="secondary" to={cancelTo}>
            Cancel
          </Button>
        ) : (
          <Button variant="secondary" onClick={handleReset} disabled={!dirty || submitting}>
            Cancel
          </Button>
        )}
        <Button type="submit" loading={submitting} disabled={!cancelTo && !dirty}>
          Save changes
        </Button>
      </div>

      <Toast message={photoError} onDismiss={clearPhotoError} />
    </form>
  );
}
