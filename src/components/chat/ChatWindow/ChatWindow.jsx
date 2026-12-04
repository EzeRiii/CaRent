import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowLeft, FiExternalLink, FiSend } from "react-icons/fi";
import { MdDirectionsCar } from "react-icons/md";
import { QUICK_REPLIES } from "../../../constants/chatConstants";
import { useAttachment } from "../../../hooks/useAttachment";
import { useAuth } from "../../../hooks/useAuth";
import { usePublicProfile } from "../../../hooks/usePublicProfiles";
import { useBookings } from "../../../hooks/useBookings";
import { useTyping } from "../../../hooks/useTyping";
import { buildPath } from "../../../constants/routePaths";
import { canShowSeen, getChatCar, getChatPerson, getOtherPerson, normalizeChatPrivacy } from "../../../utils/chatHelpers";
import { bookingForChat } from "../../../utils/bookings";
import { formatDate, formatHostName } from "../../../utils/formatters";
import FavoriteButton from "../../cars/FavoriteButton/FavoriteButton";
import PriceTag from "../../cars/PriceTag/PriceTag";
import RatingSummary from "../../ratings/RatingSummary/RatingSummary";
import StatusBadge from "../../cars/StatusBadge/StatusBadge";
import BookingBanner from "../../bookings/BookingBanner/BookingBanner";
import AttachmentButton from "../AttachmentButton/AttachmentButton";
import AttachmentPreview from "../AttachmentPreview/AttachmentPreview";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import MessageBubble from "../MessageBubble/MessageBubble";
import styles from "./ChatWindow.module.css";

function dayKey(timestamp) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

function dayLabel(timestamp) {
  if (!timestamp) return "";
  const date = new Date(timestamp);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return "Today";
  if (date.toDateString() === yesterday.toDateString()) return "Yesterday";
  return formatDate(date);
}

export default function ChatWindow({
  conversation,
  listing,
  messages,
  currentUserId,
  currentUserName,
  favorite,
  onFavorite,
  onBack,
  onSend,
  onRetry,
  onDiscard,
  listingPath,
}) {
  const [draft, setDraft] = useState("");
  const attachment = useAttachment();
  const { user } = useAuth();
  const myPrivacy = normalizeChatPrivacy(user?.chat_privacy);
  const otherId = getOtherPerson(conversation, currentUserId).id;
  const otherProfile = usePublicProfile(otherId);
  // The other person as they are now (current name and photo), whether they own the car or rent it
  const person = getChatPerson(conversation, currentUserId, otherProfile);
  const otherIsOwner = otherId === conversation.ownerId;
  const profilePath = buildPath.userProfile(otherId);
  const typing = useTyping(conversation, currentUserId, myPrivacy.show_typing);
  const { bookings } = useBookings();
  const booking = bookingForChat(bookings, conversation);
  const messagesRef = useRef(null);
  const otherName = formatHostName(person.name);
  const { model, photo, price } = getChatCar(conversation, listing);

  useEffect(() => {
    if (messagesRef.current) {
      messagesRef.current.scrollTop = messagesRef.current.scrollHeight;
    }
  }, [messages, typing.otherTyping]);

  // "Seen" goes under my latest message once the other person has opened the chat
  // (only when both people share it: see Settings, Chat privacy). Messages still on their
  // way don't count.
  const lastMessage = messages.findLast((message) => !message.pending);
  const seenId =
    lastMessage?.senderId === currentUserId &&
    (conversation.unread?.[otherId] ?? 0) === 0 &&
    canShowSeen(myPrivacy, otherProfile?.chat_privacy ?? null)
      ? lastMessage.id
      : null;

  const canSend = Boolean(draft.trim() || attachment.file);

  // Quick replies are text only, so they never carry the pending file.
  // Sending is instant: the message shows in the chat with "Sending…" and the composer clears.
  const submit = (text, file = null) => {
    typing.stop();
    const sent = onSend(text, file);
    if (!sent) return;
    if (file || text === draft) {
      setDraft("");
      attachment.clear();
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (canSend) submit(draft, attachment.file);
  };

  return (
    <section
      className={styles.window}
      aria-label={`Chat with ${otherName}`}
      {...attachment.dropProps}
    >
      <header className={styles.header}>
        <button type="button" className={styles.back} onClick={onBack} aria-label="Back to inbox">
          <FiArrowLeft size={22} aria-hidden="true" />
        </button>
        <Link to={profilePath} className={styles.personLink} title={`View ${otherName}'s profile`}>
          <ChatAvatar name={person.name} photoUrl={person.photoUrl} size={42} />
        </Link>
        <div className={styles.ownerInfo}>
          <h2 className={styles.ownerName}>
            <Link to={profilePath} className={styles.nameLink}>
              {otherName}
            </Link>
          </h2>
          {/* The car's rating and pickup area describe the owner, so only show them for the owner */}
          {listing && otherIsOwner && (
            <div className={styles.ownerMeta}>
              <RatingSummary avg={listing.avg_rating} count={listing.rating_count} />
              {listing.location && <span>{listing.location}</span>}
            </div>
          )}
        </div>
      </header>

      <div className={styles.carCard}>
        {photo ? (
          <img className={styles.carImage} src={photo} alt={model} />
        ) : (
          <span className={styles.carPlaceholder} aria-hidden="true"><MdDirectionsCar size={28} /></span>
        )}
        <div className={styles.carInfo}>
          <div className={styles.carMeta}>
            {listing?.status && <StatusBadge status={listing.status} />}
            {listing?.location && <span className={styles.location}>{listing.location}</span>}
          </div>
          <p className={styles.model}>{model}</p>
          {price != null && <PriceTag amount={price} />}
        </div>
        <div className={styles.carActions}>
          <Link to={listingPath} className={styles.listingLink}>
            View listing <FiExternalLink size={15} aria-hidden="true" />
          </Link>
          <FavoriteButton active={favorite} onToggle={onFavorite} label={model} />
        </div>
      </div>

      <BookingBanner booking={booking} />

      <div className={styles.messages} ref={messagesRef} aria-live="polite">
        {messages.map((message, index) => {
          const currentDay = dayKey(message.createdAt);
          const previousDay = dayKey(messages[index - 1]?.createdAt);
          const showDivider = currentDay && currentDay !== previousDay;
          return (
            <div className={styles.messageGroup} key={message.id}>
              {showDivider && <span className={styles.dayDivider}>{dayLabel(message.createdAt)}</span>}
              <MessageBubble
                message={message}
                isMine={message.senderId === currentUserId}
                seen={message.id === seenId}
                senderPhoto={person.photoUrl}
                profilePath={profilePath}
                onRetry={onRetry}
                onDiscard={onDiscard}
                senderName={message.senderId === currentUserId ? currentUserName : person.name}
              />
            </div>
          );
        })}
        {typing.otherTyping && <p className={styles.typing}>{otherName} is typing…</p>}
      </div>

      <footer className={styles.composer}>
        <div className={styles.quickReplies} aria-label="Quick replies">
          {QUICK_REPLIES.map((reply) => (
            <button
              key={reply}
              type="button"
              className={styles.quickReply}
              onClick={() => submit(reply)}
            >
              {reply}
            </button>
          ))}
        </div>
        {attachment.error && (
          <p className={styles.attachError} role="alert">
            {attachment.error}
          </p>
        )}
        {attachment.file && (
          <AttachmentPreview
            file={attachment.file}
            onRemove={attachment.clear}
          />
        )}
        <form className={styles.form} onSubmit={handleSubmit}>
          <AttachmentButton onPick={attachment.pick} />
          <label className={styles.visuallyHidden} htmlFor="message-draft">Write a message</label>
          <input
            id="message-draft"
            className={styles.input}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (event.target.value.trim()) typing.notify();
              else typing.stop();
            }}
            placeholder={`Write a message to ${otherName}...`}
            autoComplete="off"
          />
          <button type="submit" className={styles.send} disabled={!canSend}>
            <span>Send</span>
            <FiSend size={17} aria-hidden="true" />
          </button>
        </form>
      </footer>
    </section>
  );
}
