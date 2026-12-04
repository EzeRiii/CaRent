const FALLBACK_NAME = "CaRent user";

// Each person chooses whether the other can see when they've read a message ("Seen")
// and when they're typing. On by default.
export function normalizeChatPrivacy(raw) {
  return { show_seen: raw?.show_seen !== false, show_typing: raw?.show_typing !== false };
}

// "Seen" is private both ways: it shows only when I share it and the other person does too.
// theirs is their privacy settings, or null while their profile hasn't loaded (then it stays hidden).
export function canShowSeen(mine, theirs) {
  return Boolean(mine?.show_seen) && Boolean(theirs?.show_seen);
}

// The other person in a chat as they are now: their current profile name and photo win over
// the name saved when the chat started. profile may be undefined/null (not loaded / none).
export function getChatPerson(conversation, uid, profile) {
  const { id, name } = getOtherPerson(conversation, uid);
  return {
    id,
    name: profile?.name?.trim() || name,
    photoUrl: profile?.photo_url || "",
  };
}

// The other person in a chat, from the logged-in user's point of view
export function getOtherPerson(conversation, uid) {
  const iAmOwner = uid === conversation.ownerId;
  return {
    id: iAmOwner ? conversation.renterId : conversation.ownerId,
    name:
      (iAmOwner ? conversation.renterName : conversation.ownerName) ||
      FALLBACK_NAME,
  };
}

// What a chat shows about its car. A chat keeps a copy of the car's model, photo and price
// from when it was opened, and the owner can edit the listing after that, so the listing as
// it is now wins. The copy is only used when the listing isn't available (for example it was
// deleted, or hasn't loaded yet).
export function getChatCar(conversation, listing) {
  if (listing) {
    return { model: listing.model, photo: listing.photo_url ?? "", price: listing.price_per_day };
  }
  return {
    model: conversation.carModel || "",
    photo: conversation.carPhotoUrl || "",
    price: conversation.carPricePerDay,
  };
}

export function getInitials(name) {
  const letters = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]);
  return letters.join("").toUpperCase() || "?";
}

// "now", "5m", "3h", "2d", then "Nov 12"
export function formatChatTime(ms) {
  if (!ms) return "";
  const minutes = Math.floor((Date.now() - ms) / 60000);
  if (minutes < 1) return "now";
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(ms).toLocaleDateString("en-PH", {
    month: "short",
    day: "numeric",
  });
}
// How many unread messages each chat has for this user: { [conversationId]: count }
export function unreadCounts(conversations, uid) {
  return Object.fromEntries(conversations.map((c) => [c.id, c.unread?.[uid] ?? 0]));
}

// The chats that just got a new message from the other person: their unread count went up
// since `before` (a chat that wasn't there before counts from 0). Newest first, as given.
export function findIncomingChats(before, conversations, uid) {
  return conversations
    .filter((c) => c.lastSenderId !== uid)
    .filter((c) => (c.unread?.[uid] ?? 0) > (before[c.id] ?? 0))
    .map((c) => c.id);
}

// A time line goes above a message when it starts a new stretch of the chat: the first
// message, a new day, or after a quiet gap. Messages without a time yet (still sending) don't.
const TIME_BREAK_GAP_MS = 15 * 60 * 1000;

export function needsTimeBreak(previousAt, currentAt) {
  if (!currentAt) return false;
  if (!previousAt) return true;
  const a = new Date(previousAt);
  const b = new Date(currentAt);
  return a.toDateString() !== b.toDateString() || currentAt - previousAt > TIME_BREAK_GAP_MS;
}

// "3:42 PM" today, "Yesterday 3:42 PM", "Mon 3:42 PM" this week, "Nov 12, 3:42 PM" this year,
// "Nov 12, 2025, 3:42 PM" before that
export function formatChatStamp(ms, now = new Date()) {
  const date = new Date(ms);
  const time = date.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const daysAgo = Math.round((startOfDay(now) - startOfDay(date)) / 86400000);
  if (daysAgo === 0) return time;
  if (daysAgo === 1) return `Yesterday ${time}`;
  if (daysAgo > 1 && daysAgo < 7) {
    return `${date.toLocaleDateString("en-US", { weekday: "short" })} ${time}`;
  }
  const day = date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    ...(date.getFullYear() !== now.getFullYear() && { year: "numeric" }),
  });
  return `${day}, ${time}`;
}
