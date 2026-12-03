import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MdClose, MdOpenInFull, MdRemove, MdSend } from "react-icons/md";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import { useAuth } from "../../../hooks/useAuth";
import { useChatDock } from "../../../hooks/useChatDock";
import { useConversation } from "../../../hooks/useConversation";
import { useMessages } from "../../../hooks/useMessages";
import { LOAD_STATUS } from "../../../constants/loadStatus";
import { QUICK_REPLY } from "../../../constants/chatDock";
import { buildPath } from "../../../constants/routePaths";
import { getOtherPerson } from "../../../utils/chatHelpers";
import { formatPrice } from "../../../utils/formatters";
import { MAX_MESSAGE_LENGTH } from "../../../utils/validators";
import styles from "./ChatBox.module.css";

// One small chat window in the bottom-right dock.
export default function ChatBox({ conversationId, minimized }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { closeChat, toggleMinimize } = useChatDock();
  const { conversation, status: conversationStatus } =
    useConversation(conversationId);
  // A minimized chat stays quiet: no message stream, and nothing is marked as read
  const {
    messages,
    status: messagesStatus,
    send,
  } = useMessages(minimized ? null : conversation);

  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const listRef = useRef(null);

  // Keep the newest message in view
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, minimized]);

  const other = conversation ? getOtherPerson(conversation, user.uid) : null;
  const name = other?.name ?? "Chat";
  const hasUnread =
    minimized && (conversation?.unread?.[user.uid] ?? 0) > 0;

  const handleExpand = () => {
    closeChat(conversationId);
    navigate(buildPath.chat(conversationId));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (sending || !text.trim()) return;
    setSending(true);
    setError("");
    try {
      await send(text);
      setText("");
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  let body;
  if (conversationStatus === LOAD_STATUS.LOADING) {
    body = <p className={styles.note}>Loading…</p>;
  } else if (!conversation || messagesStatus === LOAD_STATUS.ERROR) {
    body = (
      <p className={styles.note}>
        Couldn&apos;t open this chat. Close it and try again.
      </p>
    );
  } else if (messagesStatus === LOAD_STATUS.LOADING) {
    body = <p className={styles.note}>Loading…</p>;
  } else if (messages.length === 0) {
    body = (
      <div className={styles.intro}>
        <p>
          Start a chat with {name} about the {conversation.carModel}.
        </p>
        <button
          type="button"
          className={styles.quick}
          onClick={() => setText(QUICK_REPLY)}
        >
          {QUICK_REPLY}
        </button>
      </div>
    );
  } else {
    body = messages.map((message) => {
      const mine = message.senderId === user.uid;
      return (
        <div
          key={message.id}
          className={`${styles.row} ${mine ? styles.mine : ""}`}
        >
          <p
            className={styles.bubble}
            title={
              message.createdAt
                ? new Date(message.createdAt).toLocaleString("en-PH", {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })
                : undefined
            }
          >
            {message.text}
          </p>
        </div>
      );
    });
  }

  return (
    <section
      className={`${styles.box} ${minimized ? styles.minimized : ""}`}
      aria-label={`Chat with ${name}`}
    >
      <header className={styles.header}>
        <button
          type="button"
          className={styles.headerMain}
          aria-expanded={!minimized}
          onClick={() => toggleMinimize(conversationId)}
        >
          <ChatAvatar name={name} size={32} />
          <span className={styles.name}>{name}</span>
          {hasUnread && (
            <span className={styles.dot} role="img" aria-label="New message" />
          )}
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Open in full screen"
          title="Open in full screen"
          onClick={handleExpand}
        >
          <MdOpenInFull size={16} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label={minimized ? "Expand chat" : "Minimize chat"}
          title={minimized ? "Expand" : "Minimize"}
          onClick={() => toggleMinimize(conversationId)}
        >
          <MdRemove size={20} aria-hidden="true" />
        </button>
        <button
          type="button"
          className={styles.iconButton}
          aria-label="Close chat"
          title="Close"
          onClick={() => closeChat(conversationId)}
        >
          <MdClose size={20} aria-hidden="true" />
        </button>
      </header>

      {!minimized && (
        <>
          {conversation && (
            <Link
              to={buildPath.listing(conversation.carId)}
              className={styles.car}
            >
              {conversation.carPhotoUrl ? (
                <img
                  className={styles.carPhoto}
                  src={conversation.carPhotoUrl}
                  alt=""
                />
              ) : (
                <span className={styles.carPhoto} aria-hidden="true" />
              )}
              <span className={styles.carText}>
                <span className={styles.carModel}>{conversation.carModel}</span>
                <span className={styles.carPrice}>
                  {formatPrice(conversation.carPricePerDay)} per day
                </span>
              </span>
            </Link>
          )}

          <div
            className={styles.messages}
            ref={listRef}
            role="log"
            aria-live="polite"
            aria-label="Messages"
          >
            {body}
          </div>

          {error && (
            <p className={styles.error} role="alert">
              {error}
            </p>
          )}

          <form className={styles.form} onSubmit={handleSubmit}>
            <input
              name="message"
              className={styles.input}
              value={text}
              onChange={(e) => setText(e.target.value)}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Aa"
              aria-label="Write a message"
              autoComplete="off"
            />
            <button
              type="submit"
              className={styles.send}
              disabled={sending || !text.trim()}
              aria-label="Send message"
            >
              <MdSend size={20} aria-hidden="true" />
            </button>
          </form>
        </>
      )}
    </section>
  );
}