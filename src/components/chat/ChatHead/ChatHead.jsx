import { MdClose } from "react-icons/md";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import { useAuth } from "../../../hooks/useAuth";
import { useChatDock } from "../../../hooks/useChatDock";
import { useConversation } from "../../../hooks/useConversation";
import { useUserProfile } from "../../../hooks/useUserProfile";
import { getOtherPerson } from "../../../utils/chatHelpers";
import styles from "./ChatHead.module.css";

// Its own component, so the profile is only fetched once we know who the other person is
function HeadAvatar({ personId, name }) {
  const { profile } = useUserProfile(personId);
  return <ChatAvatar name={name} size={56} photoUrl={profile?.photo_url} />;
}

// A minimized chat: the other person's round photo with an unread count.
export default function ChatHead({ conversationId }) {
  const { user } = useAuth();
  const { toggleMinimize, closeChat } = useChatDock();
  const { conversation } = useConversation(conversationId);

  const other = conversation ? getOtherPerson(conversation, user.uid) : null;
  const name = other?.name ?? "Chat";
  const unread = conversation?.unread?.[user.uid] ?? 0;
  const label =
    unread > 0
      ? `Open chat with ${name}, ${unread} unread`
      : `Open chat with ${name}`;

  return (
    <div className={styles.head}>
      <button
        type="button"
        className={styles.open}
        aria-label={label}
        title={name}
        onClick={() => toggleMinimize(conversationId)}
      >
        {other ? (
          <HeadAvatar personId={other.id} name={name} />
        ) : (
          <ChatAvatar name={name} size={56} />
        )}
        {unread > 0 && (
          <span className={styles.badge} aria-hidden="true">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>

      <button
        type="button"
        className={styles.close}
        aria-label={`Close chat with ${name}`}
        title="Close"
        onClick={() => closeChat(conversationId)}
      >
        <MdClose size={14} aria-hidden="true" />
      </button>
    </div>
  );
}