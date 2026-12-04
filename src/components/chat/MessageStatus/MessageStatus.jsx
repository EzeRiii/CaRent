import { MdErrorOutline } from "react-icons/md";
import { OUTBOX } from "../../../hooks/useMessages";
import styles from "./MessageStatus.module.css";

// Under a message that hasn't reached the server: "Sending…", or "Not sent" with Retry/Remove.
export default function MessageStatus({ message, onRetry, onDiscard }) {
  if (message.pending === OUTBOX.SENDING) {
    return (
      <span className={styles.sending}>
        <span className={styles.dot} aria-hidden="true" />
        Sending…
      </span>
    );
  }

  return (
    <span className={styles.failed} role="alert">
      <MdErrorOutline size={14} aria-hidden="true" />
      <span title={message.error || undefined}>Not sent</span>
      <button type="button" className={styles.action} onClick={() => onRetry(message.id)}>
        Retry
      </button>
      <button type="button" className={styles.action} onClick={() => onDiscard(message.id)}>
        Remove
      </button>
    </span>
  );
}
