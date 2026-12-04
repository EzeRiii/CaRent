import { Link } from "react-router-dom";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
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
// senderPhoto / profilePath: the other person's photo, and their public profile (the avatar links there)
export default function MessageBubble({
  message,
  isMine,
  senderName,
  senderPhoto = "",
  profilePath = "",
  seen = false,
  onRetry,
  onDiscard,
}) {
  const time = formatTime(message.createdAt);
  // A photo with no text shows on its own, without the coloured bubble around it
  const photoOnly = !message.text && message.attachment?.type?.startsWith("image/");

  return (
    <article
      className={`${styles.row} ${isMine ? styles.mine : styles.theirs} ${message.pending ? styles.pending : ""}`}
    >
      {!isMine &&
        (profilePath ? (
          // The header already has a keyboard link to the profile, so this one is mouse-only
          <Link to={profilePath} className={styles.avatar} tabIndex={-1} aria-hidden="true">
            <ChatAvatar name={senderName} photoUrl={senderPhoto} size={32} />
          </Link>
        ) : (
          <span className={styles.avatar}>
            <ChatAvatar name={senderName} photoUrl={senderPhoto} size={32} />
          </span>
        ))}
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
