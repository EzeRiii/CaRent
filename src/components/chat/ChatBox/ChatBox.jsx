import { Fragment, useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { MdClose, MdOpenInFull, MdRemove, MdSend } from "react-icons/md";
import BookingBanner from "../../bookings/BookingBanner/BookingBanner";
import AttachmentButton from "../AttachmentButton/AttachmentButton";
import AttachmentPreview from "../AttachmentPreview/AttachmentPreview";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import MessageAttachment from "../MessageAttachment/MessageAttachment";
import MessageStatus from "../MessageStatus/MessageStatus";
import { useAttachment } from "../../../hooks/useAttachment";
import { useAuth } from "../../../hooks/useAuth";
import { useBookings } from "../../../hooks/useBookings";
import { useCar } from "../../../hooks/useCar";
import { usePublicProfile } from "../../../hooks/usePublicProfiles";
import { useChatDock } from "../../../hooks/useChatDock";
import { useConversation } from "../../../hooks/useConversation";
import { useMessages } from "../../../hooks/useMessages";
import { useTyping } from "../../../hooks/useTyping";
import { LOAD_STATUS } from "../../../constants/loadStatus";
import { QUICK_REPLY } from "../../../constants/chatDock";
import { buildPath } from "../../../constants/routePaths";
import {
  canShowSeen,
  formatChatStamp,
  getChatCar,
  getChatPerson,
  getOtherPerson,
  needsTimeBreak,
  normalizeChatPrivacy,
} from "../../../utils/chatHelpers";
import { bookingForChat } from "../../../utils/bookings";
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
    retry,
    discard,
  } = useMessages(minimized ? null : conversation);

  const attachment = useAttachment();
  // The listing as it is now: the owner may have edited it since this chat was opened
  const { car: liveCar } = useCar(conversation?.carId);
  const chatCar = conversation ? getChatCar(conversation, liveCar) : null;
  const myPrivacy = normalizeChatPrivacy(user.chat_privacy);
  const otherId = conversation ? getOtherPerson(conversation, user.uid).id : null;
  const otherProfile = usePublicProfile(otherId);
  const typing = useTyping(conversation, user.uid, myPrivacy.show_typing);
  const { bookings } = useBookings();
  const booking = bookingForChat(bookings, conversation);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const listRef = useRef(null);

  // Keep the newest message in view
  useEffect(() => {
    const list = listRef.current;
    if (list) list.scrollTop = list.scrollHeight;
  }, [messages.length, minimized, typing.otherTyping]);

  // The other person as they are now: current name and photo
  const other = conversation ? getChatPerson(conversation, user.uid, otherProfile) : null;
  const name = other?.name ?? "Chat";
  const hasUnread =
    minimized && (conversation?.unread?.[user.uid] ?? 0) > 0;

  const handleExpand = () => {
    closeChat(conversationId);
    navigate(buildPath.chat(conversationId));
  };

  // Sending is instant: the message shows with "Sending…" and the composer clears.
  // Only a message that can't be sent at all is refused here (the composer keeps it).
  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() && !attachment.file) return;
    setError("");
    typing.stop();
    try {
      send(text, attachment.file);
      setText("");
      attachment.clear();
    } catch (err) {
      setError(err.message);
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
          Start a chat with {name} about the {chatCar.model}.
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
    // "Seen" goes under my latest message once the other person has opened the chat
    // (messages still on their way don't count)
    const last = messages.findLast((message) => !message.pending);
    const seenId =
      last?.senderId === user.uid &&
      (conversation.unread?.[other.id] ?? 0) === 0 &&
      canShowSeen(myPrivacy, otherProfile?.chat_privacy ?? null)
        ? last.id
        : null;
    body = messages.map((message, index) => {
      const mine = message.senderId === user.uid;
      const timeBreak = needsTimeBreak(messages[index - 1]?.createdAt, message.createdAt);
      return (
        <Fragment key={message.id}>
          {timeBreak && (
            <time className={styles.timeBreak} dateTime={new Date(message.createdAt).toISOString()}>
              {formatChatStamp(message.createdAt)}
            </time>
          )}
          <div className={`${styles.row} ${mine ? styles.mine : ""}`}>
            <div
              className={`${styles.bubble} ${
                !message.text && message.attachment?.type?.startsWith("image/") ? styles.photoOnly : ""
              }`}
              title={
                message.createdAt
                  ? new Date(message.createdAt).toLocaleString("en-PH", {
                      dateStyle: "medium",
                      timeStyle: "short",
                    })
                  : undefined
              }
            >
              {message.attachment && (
                <MessageAttachment attachment={message.attachment} sending={message.pending === "sending"} />
              )}
              {message.text && <p className={styles.text}>{message.text}</p>}
            </div>
            {message.pending && (
              <MessageStatus message={message} onRetry={retry} onDiscard={discard} />
            )}
            {message.id === seenId && <span className={styles.seen}>Seen</span>}
          </div>
        </Fragment>
      );
    });
  }

  return (
    <section
      className={`${styles.box} ${minimized ? styles.minimized : ""}`}
      aria-label={`Chat with ${name}`}
      {...attachment.dropProps}
    >
      <header className={styles.header}>
        {other ? (
          <Link
            to={buildPath.userProfile(other.id)}
            className={styles.personLink}
            aria-label={`View ${name}'s profile`}
            title={`View ${name}'s profile`}
          >
            <ChatAvatar name={name} photoUrl={other.photoUrl} size={32} />
          </Link>
        ) : (
          <ChatAvatar name={name} size={32} />
        )}
        <button
          type="button"
          className={styles.headerMain}
          aria-expanded={!minimized}
          onClick={() => toggleMinimize(conversationId)}
        >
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
              {chatCar.photo ? (
                <img
                  className={styles.carPhoto}
                  src={chatCar.photo}
                  alt=""
                />
              ) : (
                <span className={styles.carPhoto} aria-hidden="true" />
              )}
              <span className={styles.carText}>
                <span className={styles.carModel}>{chatCar.model}</span>
                <span className={styles.carPrice}>
                  {formatPrice(chatCar.price)} per day
                </span>
              </span>
            </Link>
          )}

          <BookingBanner booking={booking} compact />

          <div
            className={styles.messages}
            ref={listRef}
            role="log"
            aria-live="polite"
            aria-label="Messages"
          >
            {body}
            {typing.otherTyping && <p className={styles.typing}>{name} is typing…</p>}
          </div>

          {(error || attachment.error) && (
            <p className={styles.error} role="alert">
              {error || attachment.error}
            </p>
          )}

          {attachment.file && (
            <div className={styles.pending}>
              <AttachmentPreview
                file={attachment.file}
                onRemove={attachment.clear}
              />
            </div>
          )}

          <form className={styles.form} onSubmit={handleSubmit}>
            <AttachmentButton
              onPick={attachment.pick}
              size={40}
            />
            <input
              name="message"
              className={styles.input}
              value={text}
              onChange={(e) => {
                setText(e.target.value);
                if (e.target.value.trim()) typing.notify();
                else typing.stop();
              }}
              maxLength={MAX_MESSAGE_LENGTH}
              placeholder="Aa"
              aria-label="Write a message"
              autoComplete="off"
            />
            <button
              type="submit"
              className={styles.send}
              disabled={!text.trim() && !attachment.file}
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