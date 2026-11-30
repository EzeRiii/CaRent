import { getInitials } from "../../../utils/chatHelpers";
import styles from "./ChatAvatar.module.css";

export default function ChatAvatar({ name, size = 40 }) {
  return (
    <span
      className={styles.avatar}
      style={{ "--avatar-size": `${size}px` }}
      aria-hidden="true"
    >
      {getInitials(name)}
    </span>
  );
}