const FALLBACK_NAME = "CaRent user";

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