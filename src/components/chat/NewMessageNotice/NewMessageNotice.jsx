import { useEffect } from "react";
import { MdClose } from "react-icons/md";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import { useAuth } from "../../../hooks/useAuth";
import { useChatDock } from "../../../hooks/useChatDock";
import { usePublicProfile } from "../../../hooks/usePublicProfiles";
import { getChatPerson, getOtherPerson } from "../../../utils/chatHelpers";
import styles from "./NewMessageNotice.module.css";

const HIDE_AFTER_MS = 8000;

// "New message from …" in the bottom-right corner on narrow screens, where chats don't dock.
// Tapping it opens the chat. Hides by itself, and as soon as the chat is read.
export default function NewMessageNotice() {
  const { user } = useAuth();
  const { noticeChat, dismissNotice, openChat } = useChatDock();
  const otherId = noticeChat ? getOtherPerson(noticeChat, user?.uid).id : null;
  const profile = usePublicProfile(otherId);

  const messageKey = noticeChat ? `${noticeChat.id}:${noticeChat.lastMessageAt}` : null;
  useEffect(() => {
    if (!messageKey) return undefined;
    const timer = setTimeout(dismissNotice, HIDE_AFTER_MS);
    return () => clearTimeout(timer);
  }, [messageKey, dismissNotice]);

  const person = noticeChat ? getChatPerson(noticeChat, user?.uid, profile) : null;

  return (
    <div className={styles.region} role="status" aria-live="polite">
      {noticeChat && (
        <div className={styles.notice} key={messageKey}>
          <button
            type="button"
            className={styles.open}
            onClick={() => {
              dismissNotice();
              openChat(noticeChat.id);
            }}
          >
            <ChatAvatar name={person.name} photoUrl={person.photoUrl} size={40} />
            <span className={styles.text}>
              <span className={styles.name}>New message from {person.name}</span>
              <span className={styles.preview}>{noticeChat.lastMessage}</span>
            </span>
          </button>
          <button
            type="button"
            className={styles.close}
            onClick={dismissNotice}
            aria-label="Dismiss"
          >
            <MdClose size={18} aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}
