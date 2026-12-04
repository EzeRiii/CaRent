import { MdInsertDriveFile } from "react-icons/md";
import { useAttachmentUrl } from "../../../hooks/useAttachmentUrl";
import { useImageLoaded } from "../../../hooks/useImageLoaded";
import { formatFileSize } from "../../../utils/formatters";
import { ATTACHMENT_TYPES } from "../../../utils/validators";
import styles from "./MessageAttachment.module.css";

// A photo in a message. The frame keeps its size from the start, so the chat doesn't jump
// when the photo arrives: it shimmers until then, and the photo fades in.
function ChatPhoto({ url, name, sending }) {
  const { loaded, imageProps } = useImageLoaded(url);
  const frameClass = `${styles.image} ${!loaded ? styles.loading : ""} ${sending ? styles.sending : ""}`;
  const img = url && (
    <img
      {...imageProps}
      src={url}
      alt={name}
      loading="lazy"
      decoding="async"
      className={loaded ? styles.loaded : ""}
    />
  );

  // While it's sending (or still loading) there's nothing to open yet
  if (sending || !url) {
    return (
      <span className={frameClass} role="img" aria-label={sending ? `${name}, sending` : `${name}, loading`}>
        {img}
        {sending && <span className={styles.spinner} aria-hidden="true" />}
      </span>
    );
  }
  return (
    <a className={frameClass} href={url} target="_blank" rel="noopener noreferrer" aria-busy={!loaded || undefined}>
      {img}
    </a>
  );
}

// A file inside a message: photos show as a picture, everything else as a file link.
// Both open in a new tab. sending: the message hasn't reached the server yet.
export default function MessageAttachment({ attachment, sending = false }) {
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

  if (type.startsWith("image/")) return <ChatPhoto url={url} name={name} sending={sending} />;

  const content = (
    <>
      <MdInsertDriveFile size={24} aria-hidden="true" />
      <span className={styles.text}>
        <span className={styles.name}>{name}</span>
        <span className={styles.meta}>{sending || url ? meta : "Loading…"}</span>
      </span>
      {sending && <span className={`${styles.spinner} ${styles.fileSpinner}`} aria-hidden="true" />}
    </>
  );

  return url && !sending ? (
    <a className={styles.file} href={url} target="_blank" rel="noopener noreferrer">
      {content}
    </a>
  ) : (
    <span className={`${styles.file} ${sending ? styles.sending : ""}`}>{content}</span>
  );
}
