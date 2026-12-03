import ChatBox from "../ChatBox/ChatBox";
import ChatHead from "../ChatHead/ChatHead";
import { useChatDock } from "../../../hooks/useChatDock";
import styles from "./ChatDock.module.css";

// Open chats as windows, minimized chats as round photos, along the bottom-right edge.
export default function ChatDock() {
  const { chats, fullPageMode } = useChatDock();

  // Phones and the Messages page use the full-screen chat instead
  if (fullPageMode || chats.length === 0) return null;

  const openChats = chats.filter((chat) => !chat.minimized);
  const minimizedChats = chats.filter((chat) => chat.minimized);

  return (
    <div className={styles.dock}>
      {minimizedChats.length > 0 && (
        <div className={styles.heads}>
          {minimizedChats.map((chat) => (
            <ChatHead key={chat.id} conversationId={chat.id} />
          ))}
        </div>
      )}
      {openChats.map((chat) => (
        <ChatBox key={chat.id} conversationId={chat.id} />
      ))}
    </div>
  );
}