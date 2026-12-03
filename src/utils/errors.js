// While developing, a Firebase "permission denied" is almost always a rules problem, and the
// friendly message hides that. Add the cause to the message in dev builds only: people using
// the live site just see the friendly message.
const RULES_CODES = new Set(["permission-denied", "unauthenticated", "storage/unauthorized"]);

export function friendlyMessage(message, error) {
  if (!import.meta.env.DEV) return message;
  if (RULES_CODES.has(error?.code)) return `${message} (Firebase: ${error.code}. Check the rules.)`;
  if (error?.code === "failed-precondition") return `${message} (Firebase: this query needs an index.)`;
  return message;
}
