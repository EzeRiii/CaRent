import { getInitials } from "../../../utils/formatters";
import MessageAttachment from "../MessageAttachment/MessageAttachment";
import styles from "./MessageBubble.module.css";

function formatTime(timestamp) {
  if (!timestamp) return "";
  return new Date(timestamp).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
  });
}

// seen: show "Seen" under this message (the viewer's latest one, once the other person read it)
export default function MessageBubble({ message, isMine, senderName, seen = false }) {
  const time = formatTime(message.createdAt);

  return (
    <article className={`${styles.row} ${isMine ? styles.mine : styles.theirs}`}>
      {!isMine && (
        <span className={styles.avatar} aria-hidden="true">
          {getInitials(senderName)}
        </span>
      )}
      <div className={styles.message}>
        <div className={styles.bubble}>
          {message.attachment && <MessageAttachment attachment={message.attachment} />}
          {message.text && <p className={styles.text}>{message.text}</p>}
        </div>
        {(time || seen) && (
          <span className={styles.meta}>
            {time && <time className={styles.time}>{time}</time>}
            {seen && <span className={styles.seen}>Seen</span>}
          </span>
        )}
      </div>
    </article>
  );
}
