import { getInitials } from "../../../utils/formatters";
import MessageAttachment from "../MessageAttachment/MessageAttachment";
import MessageStatus from "../MessageStatus/MessageStatus";
import styles from "./MessageBubble.module.css";

function formatTime(timestamp) {
  if (!timestamp) return "";
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

// seen: show "Seen" under this message (the viewer's latest one, once the other person read it)
// A message still on its way (message.pending) shows "Sending…" or "Not sent" instead of the time.
export default function MessageBubble({ message, isMine, senderName, seen = false, onRetry, onDiscard }) {
  const time = formatTime(message.createdAt);
  // A photo with no text shows on its own, without the coloured bubble around it
  const photoOnly = !message.text && message.attachment?.type?.startsWith("image/");

  return (
    <article
      className={`${styles.row} ${isMine ? styles.mine : styles.theirs} ${message.pending ? styles.pending : ""}`}
    >
      {!isMine && (
        <span className={styles.avatar} aria-hidden="true">
          {getInitials(senderName)}
        </span>
      )}
      <div className={styles.message}>
        <div className={`${styles.bubble} ${photoOnly ? styles.photoOnly : ""}`}>
          {message.attachment && (
            <MessageAttachment attachment={message.attachment} sending={message.pending === "sending"} />
          )}
          {message.text && <p className={styles.text}>{message.text}</p>}
        </div>
        {message.pending ? (
          <span className={styles.meta}>
            <MessageStatus message={message} onRetry={onRetry} onDiscard={onDiscard} />
          </span>
        ) : (time || seen) && (
          <span className={styles.meta}>
            {time && <time className={styles.time}>{time}</time>}
            {seen && <span className={styles.seen}>Seen</span>}
          </span>
        )}
      </div>
    </article>
  );
}
