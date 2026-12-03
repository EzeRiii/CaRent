import { MdInsertDriveFile } from "react-icons/md";
import { useAttachmentUrl } from "../../../hooks/useAttachmentUrl";
import { formatFileSize } from "../../../utils/formatters";
import { ATTACHMENT_TYPES } from "../../../utils/validators";
import styles from "./MessageAttachment.module.css";

// A file inside a message: photos show as a picture, everything else as a file link.
// Both open in a new tab.
export default function MessageAttachment({ attachment }) {
  const { name, type, size } = attachment;
  const { url, failed } = useAttachmentUrl(attachment);
  const meta = [ATTACHMENT_TYPES[type], formatFileSize(size)].filter(Boolean).join(" · ");

  if (failed) {
    return (
      <span className={styles.file}>
        <MdInsertDriveFile size={24} aria-hidden="true" />
        <span className={styles.text}>
          <span className={styles.name}>{name}</span>
          <span className={styles.meta}>Couldn&apos;t load this file</span>
        </span>
      </span>
    );
  }

  if (type.startsWith("image/")) {
    if (!url) return <span className={`${styles.image} ${styles.loading}`} aria-hidden="true" />;
    return (
      <a className={styles.image} href={url} target="_blank" rel="noopener noreferrer">
        <img src={url} alt={name} loading="lazy" />
      </a>
    );
  }

  const content = (
    <>
      <MdInsertDriveFile size={24} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>{url ? meta : "Loading…"}</span>
      </span>
    </>
  );

  return url ? (
    <a className={styles.file} href={url} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <span className={styles.file}>{content}</span>
  );
}
