import { useEffect, useState } from "react";
import { MdClose, MdInsertDriveFile } from "react-icons/md";
import { formatFileSize } from "../../../utils/formatters";
import { ATTACHMENT_TYPES } from "../../../utils/validators";
import styles from "./AttachmentPreview.module.css";

// The file waiting to be sent, with a way to take it back out.
export default function AttachmentPreview({ file, onRemove, disabled }) {
  const [previewUrl, setPreviewUrl] = useState("");

  // Read the picked photo for the thumbnail (nothing to clean up afterwards)
  useEffect(() => {
    if (!file.type.startsWith("image/")) return;
    const reader = new FileReader();
    reader.onload = () => setPreviewUrl(reader.result);
    reader.readAsDataURL(file);
    return () => {
      reader.onload = null;
      setPreviewUrl("");
    };
  }, [file]);

  return (
    <div className={styles.preview}>
      {previewUrl ? (
        <img className={styles.thumb} src={previewUrl} alt="" />
      ) : (
        <span className={styles.thumb} aria-hidden="true">
          <MdInsertDriveFile size={22} />
        </span>
      )}
      <span className={styles.text}>
        <span className={styles.name}>{file.name}</span>
        <span className={styles.meta}>
          {[ATTACHMENT_TYPES[file.type], formatFileSize(file.size)].filter(Boolean).join(" · ")}
        </span>
      </span>
      <button
        type="button"
        className={styles.remove}
        onClick={onRemove}
        disabled={disabled}
        aria-label={`Remove ${file.name}`}
        title="Remove"
      >
        <MdClose size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
