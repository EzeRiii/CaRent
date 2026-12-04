import { useCallback, useEffect, useRef, useState } from "react";
import { setTyping } from "../services/messageService";

const SHOW_FOR_MS = 6000; // "typing…" disappears this long after the last sign of typing
const SEND_EVERY_MS = 3000; // at most one write this often while someone keeps typing
const IDLE_MS = 4000; // stop saying "typing" after this long without a key press

// conversation: from useConversation. uid: the logged-in user. enabled: the user's own
// "show when I'm typing" setting. Turned off, they neither send nor see "is typing".
// Returns otherTyping (true while the other person is typing) and, for the message box:
// notify() on every change, stop() after sending.
export function useTyping(conversation, uid, enabled = true) {
  const conversationId = conversation?.id;
  const otherId = !conversation
    ? null
    : uid === conversation.ownerId
      ? conversation.renterId
      : conversation.ownerId;
  const otherAt = otherId ? (conversation.typing?.[otherId] ?? 0) : 0;

  // Re-check after the other person's last sign of typing goes stale
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!otherAt) return;
    const remaining = SHOW_FOR_MS - (Date.now() - otherAt);
    if (remaining <= 0) return;
    const timer = setTimeout(() => setNow(Date.now()), remaining + 50);
    return () => clearTimeout(timer);
  }, [otherAt]);
  const otherTyping = enabled && otherAt > 0 && now - otherAt < SHOW_FOR_MS;

  const lastSent = useRef(0);
  const idle = useRef(null);

  const stop = useCallback(() => {
    clearTimeout(idle.current);
    if (lastSent.current && conversationId && uid) setTyping(conversationId, uid, false);
    lastSent.current = 0;
  }, [conversationId, uid]);

  const notify = useCallback(() => {
    if (!enabled || !conversationId || !uid) return;
    const time = Date.now();
    if (time - lastSent.current > SEND_EVERY_MS) {
      lastSent.current = time;
      setTyping(conversationId, uid, true);
    }
    clearTimeout(idle.current);
    idle.current = setTimeout(stop, IDLE_MS);
  }, [enabled, conversationId, uid, stop]);

  // Leaving the chat clears it too
  useEffect(() => stop, [stop]);

  return { otherTyping, notify, stop };
}
