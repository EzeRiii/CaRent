const pesoFormatter = new Intl.NumberFormat("en-PH", {
  style: "currency",
  currency: "PHP",
  maximumFractionDigits: 0,
});

const MAX_HOST_NAME_LENGTH = 16;

// 3800 -> "₱3,800"
export function formatPrice(amount) {
  return pesoFormatter.format(amount);
}

// Truncates to one decimal: 4.95 -> "4.9", 5 -> "5.0"
export function formatRating(rating) {
  return (Math.floor(rating * 10) / 10).toFixed(1);
}

// 34 -> "34", 1234 -> "1.2k"
export function formatCount(count) {
  if (count <= 999) return String(count);
  return `${(Math.floor(count / 100) / 10).toFixed(1).replace(/\.0$/, "")}k`;
}

// "Nov 12" in the current year, "Nov 12, 2027" otherwise
export function formatDate(date, now = new Date()) {
  const options = { month: "short", day: "numeric" };
  if (date.getFullYear() !== now.getFullYear()) options.year = "numeric";
  return date.toLocaleDateString("en-US", options);
}

// "Marco Polo Reyes" -> "Marco R.", capped at 16 characters
export function formatHostName(fullName = "") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "Host";
  const first = parts[0];
  const last = parts.length > 1 ? ` ${parts[parts.length - 1][0].toUpperCase()}.` : "";
  const name = `${first}${last}`;
  return name.length > MAX_HOST_NAME_LENGTH
    ? `${name.slice(0, MAX_HOST_NAME_LENGTH - 1)}…`
    : name;
}

// "Marco Reyes" -> "MR"
export function getInitials(fullName = "") {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  const first = parts[0][0];
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return `${first}${last}`.toUpperCase();
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`;
}

const TIME_UNITS = [
  { unit: "year", seconds: 365 * 24 * 60 * 60 },
  { unit: "month", seconds: 30 * 24 * 60 * 60 },
  { unit: "week", seconds: 7 * 24 * 60 * 60 },
  { unit: "day", seconds: 24 * 60 * 60 },
  { unit: "hour", seconds: 60 * 60 },
  { unit: "minute", seconds: 60 },
];

// "just now", "5 minutes ago", "2 days ago", "3 months ago"
export function formatTimeAgo(date, now = new Date()) {
  const elapsed = Math.max(0, (now.getTime() - date.getTime()) / 1000);
  const match = TIME_UNITS.find(({ seconds }) => elapsed >= seconds);
  if (!match) return "just now";
  return `${pluralize(Math.floor(elapsed / match.seconds), match.unit)} ago`;
}

// Date -> "March 2025"
export function formatMonthYear(date) {
  return date.toLocaleDateString("en-US", { month: "long", year: "numeric" });
}

// 482 -> "482 B", 52340 -> "51 KB", 3.2 MB -> "3.1 MB"
export function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

// "test@example.com" -> "te•••@example.com": enough to recognise it, not the whole address
export function maskEmail(email) {
  const at = email?.lastIndexOf("@") ?? -1;
  if (at < 1) return "";
  const name = email.slice(0, at);
  const shown = name.length > 2 ? 2 : 1;
  return `${name.slice(0, shown)}•••${email.slice(at)}`;
}
