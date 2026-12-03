import { useEffect, useId, useRef, useState } from "react";
import { MdStar, MdStarBorder } from "react-icons/md";
import FormField from "../../common/FormField/FormField";
import Button from "../../common/Button/Button";
import {
  MAX_RATING_COMMENT,
  MAX_STARS,
  validateRatingForm,
} from "../../../utils/validators";
import styles from "./RatePopup.module.css";

const STAR_VALUES = Array.from({ length: MAX_STARS }, (_, i) => i + 1);

// "Rate this car" popup.
//   initial   the user's existing { stars, comment }, or null for a new rating
//   saving    true while the save is running
//   error     a message from a failed save
//   onSubmit  called with { stars, comment } once they pass validation
//   onRemove  called when the user removes their rating (editing only)
export default function RatePopup({
  carModel,
  initial,
  saving,
  error,
  onSubmit,
  onRemove,
  onClose,
}) {
  const dialogRef = useRef(null);
  const titleId = useId();
  const [stars, setStars] = useState(initial?.stars ?? 0);
  const [hover, setHover] = useState(0);
  const [comment, setComment] = useState(initial?.comment ?? "");
  const [submitted, setSubmitted] = useState(false);

  const errors = validateRatingForm({ stars, comment });
  const shown = (name) => (submitted ? (errors[name] ?? "") : "");
  const preview = hover || stars;

  // The browser's modal dialog: traps focus, closes on Esc, dims the page
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  const handleCancel = (e) => {
    e.preventDefault(); // Esc: let the page decide
    if (!saving) onClose();
  };

  // A click on the dimmed area lands on the dialog itself
  const handleBackdropClick = (e) => {
    if (e.target === dialogRef.current && !saving) onClose();
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length > 0) return;
    onSubmit({ stars, comment });
  };

  return (
    <dialog
      ref={dialogRef}
      className={styles.dialog}
      aria-labelledby={titleId}
      onCancel={handleCancel}
      onClick={handleBackdropClick}
    >
      <form className={styles.card} onSubmit={handleSubmit} noValidate>
        <header>
          <h2 id={titleId} className={styles.title}>
            {initial ? "Edit your rating" : "Rate this car"}
          </h2>
          <p className={styles.car}>{carModel}</p>
        </header>

        <fieldset className={styles.fieldset}>
          <legend className={styles.legend}>Your rating</legend>
          <div className={styles.row}>
            {STAR_VALUES.map((value) => (
              <label
                key={value}
                className={`${styles.starLabel} ${value <= preview ? styles.on : ""}`}
                onMouseEnter={() => setHover(value)}
                onMouseLeave={() => setHover(0)}
              >
                <input
                  type="radio"
                  name="stars"
                  value={value}
                  className={styles.hidden}
                  checked={stars === value}
                  onChange={() => setStars(value)}
                />
                {value <= preview ? (
                  <MdStar size={32} aria-hidden="true" />
                ) : (
                  <MdStarBorder size={32} aria-hidden="true" />
                )}
                <span className={styles.hidden}>
                  {value} {value === 1 ? "star" : "stars"}
                </span>
              </label>
            ))}
            <span className={styles.starText} aria-hidden="true">
              {stars ? `${stars} out of ${MAX_STARS}` : "Tap a star"}
            </span>
          </div>
          {shown("stars") && (
            <p className={styles.error} role="alert">
              {shown("stars")}
            </p>
          )}
        </fieldset>

        <FormField
          label="Comment"
          name="comment"
          as="textarea"
          optional
          rows={4}
          maxLength={MAX_RATING_COMMENT}
          placeholder="How was the car and the owner?"
          hint={`${comment.length}/${MAX_RATING_COMMENT}`}
          value={comment}
          error={shown("comment")}
          onChange={(e) => setComment(e.target.value)}
        />

        {error && (
          <p className={styles.formError} role="alert">
            {error}
          </p>
        )}

        {initial && (
          <button
            type="button"
            className={styles.remove}
            disabled={saving}
            onClick={onRemove}
          >
            Remove my rating
          </button>
        )}

        <div className={styles.actions}>
          <Button type="button" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" loading={saving}>
            {initial ? "Save changes" : "Submit rating"}
          </Button>
        </div>
      </form>
    </dialog>
  );
}