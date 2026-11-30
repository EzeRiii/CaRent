import ChatBox from "../ChatBox/ChatBox";
import { useChatDock } from "../../../hooks/useChatDock";
import styles from "./ChatDock.module.css";

// Open chat windows along the bottom-right edge of the screen.
export default function ChatDock() {
  const { chats, fullPageMode } = useChatDock();

  // Phones and the Messages page use the full-screen chat instead
  if (fullPageMode || chats.length === 0) return null;

  return (
    <div className={styles.dock}>
      {chats.map((chat) => (
        <ChatBox
          key={chat.id}
          conversationId={chat.id}
          minimized={chat.minimized}
        />
      ))}
    </div>
  );
}