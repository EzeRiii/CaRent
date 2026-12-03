import { MdInsertDriveFile } from "react-icons/md";
import { formatFileSize } from "../../../utils/formatters";
import { ATTACHMENT_TYPES } from "../../../utils/validators";
import styles from "./MessageAttachment.module.css";

// A file inside a message: photos show as a picture, everything else as a file link.
// Both open in a new tab.
export default function MessageAttachment({ attachment }) {
  const { url, name, type, size } = attachment;

  if (type.startsWith("image/")) {
    return (
      <a className={styles.image} href={url} target="_blank" rel="noopener noreferrer">
        <img src={url} alt={name} loading="lazy" />
      </a>
    );
  }

  return (
    <a className={styles.file} href={url} target="_blank" rel="noopener noreferrer">
      <MdInsertDriveFile size={24} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>
          {[ATTACHMENT_TYPES[type], formatFileSize(size)].filter(Boolean).join(" · ")}
        </span>
      </span>
    </a>
  );
}
