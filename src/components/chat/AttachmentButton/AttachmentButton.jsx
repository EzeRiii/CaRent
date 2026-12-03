import { useRef } from "react";
import { MdAttachFile } from "react-icons/md";
import { ATTACHMENT_ACCEPT } from "../../../utils/validators";
import styles from "./AttachmentButton.module.css";

// A paperclip that opens the file picker. Calls onPick(file) with the chosen file.
export default function AttachmentButton({ onPick, disabled, size = 44 }) {
  const inputRef = useRef(null);

  const handleChange = (e) => {
    const file = e.target.files[0];
    e.target.value = ""; // lets the same file be picked again after removing it
    if (file) onPick(file);
  };

  return (
    <>
      <button
        type="button"
        className={styles.button}
        style={{ width: size, height: size }}
        disabled={disabled}
        aria-label="Attach a file"
        title="Attach a file"
        onClick={() => inputRef.current?.click()}
      >
        <MdAttachFile size={20} aria-hidden="true" />
      </button>
      <input
        ref={inputRef}
        type="file"
        className={styles.input}
        accept={ATTACHMENT_ACCEPT}
        onChange={handleChange}
        tabIndex={-1}
        aria-hidden="true"
      />
    </>
  );
}
