import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useAuth } from "./useAuth";
import {
  checkMessage,
  markAsRead,
  newMessageId,
  sendMessage,
  subscribeToMessages,
} from "../services/messageService";

export const OUTBOX = { SENDING: "sending", FAILED: "failed" };

// Pass the conversation object from useConversation.
//
// Sending is instant: send() puts the message in the chat right away, marked `pending:
// "sending"`, and uploads and saves it in the background. Messages go out one at a time, in
// the order they were sent. When the saved copy arrives it replaces the pending one (same id).
// A failed send stays in the chat as `pending: "failed"` with retry(id) and discard(id).
export function useMessages(conversation) {
  const { user } = useAuth();
  const uid = user?.uid;
  const conversationId = conversation?.id;
  const unreadForMe = conversation?.unread?.[uid] ?? 0;
  const [state, setState] = useState({ id: null, messages: [], error: false });
  // { id, conversation, text, file, previewUrl, createdAt, status, error }
  const [outbox, setOutbox] = useState([]);
  const queue = useRef(Promise.resolve()); // sends run one after another

  useEffect(() => {
    if (!conversationId) return;
    return subscribeToMessages(
      conversationId,
      (messages) => setState({ id: conversationId, messages, error: false }),
      () => setState({ id: conversationId, messages: [], error: true })
    );
  }, [conversationId]);

  // While this chat is open, clear my unread count
  useEffect(() => {
    if (conversationId && uid && unreadForMe > 0) {
      markAsRead(conversationId, uid).catch(() => {});
    }
  }, [conversationId, uid, unreadForMe]);

  // Free the photo previews when the hook goes away
  const outboxRef = useRef(outbox);
  useEffect(() => {
    outboxRef.current = outbox;
  }, [outbox]);
  useEffect(
    () => () => outboxRef.current.forEach((item) => item.previewUrl && URL.revokeObjectURL(item.previewUrl)),
    [],
  );

  const update = (id, patch) =>
    setOutbox((items) => items.map((item) => (item.id === id ? { ...item, ...patch } : item)));

  const remove = useCallback((id) => {
    setOutbox((items) => {
      const gone = items.find((item) => item.id === id);
      if (gone?.previewUrl) URL.revokeObjectURL(gone.previewUrl);
      return items.filter((item) => item.id !== id);
    });
  }, []);

  const deliver = useCallback(
    (item) => {
      queue.current = queue.current.then(async () => {
        try {
          await sendMessage(item.conversation, { uid }, item.text, item.file, item.id);
          remove(item.id); // the saved copy (same id) is in the chat now
        } catch (error) {
          update(item.id, { status: OUTBOX.FAILED, error: error.message });
        }
      });
    },
    [uid, remove],
  );

  // Throws only when the message can't be sent at all (empty, too long, wrong file):
  // then the composer keeps what was typed. Otherwise it returns at once.
  const send = useCallback(
    (text, file = null) => {
      if (!conversation) throw new Error("This chat is still loading. Try again in a moment.");
      const problem = checkMessage(text, file);
      if (problem) throw new Error(problem);
      const item = {
        id: newMessageId(conversation.id),
        conversation,
        text: text.trim(),
        file,
        previewUrl: file?.type.startsWith("image/") ? URL.createObjectURL(file) : "",
        createdAt: Date.now(),
        status: OUTBOX.SENDING,
        error: "",
      };
      setOutbox((items) => [...items, item]);
      deliver(item);
    },
    [conversation, deliver],
  );

  const retry = useCallback(
    (id) => {
      const item = outboxRef.current.find((entry) => entry.id === id);
      if (!item || item.status !== OUTBOX.FAILED) return;
      update(id, { status: OUTBOX.SENDING, error: "" });
      deliver(item);
    },
    [deliver],
  );

  const ready = Boolean(conversationId) && state.id === conversationId;

  // Saved messages, then this chat's unsent ones shown like messages
  const messages = useMemo(() => {
    const saved = ready ? state.messages : [];
    const savedIds = new Set(saved.map((message) => message.id));
    const pending = outbox
      .filter((item) => item.conversation.id === conversationId && !savedIds.has(item.id))
      .map((item) => ({
        id: item.id,
        senderId: uid,
        text: item.text,
        createdAt: item.createdAt,
        attachment: item.file
          ? { name: item.file.name, type: item.file.type, size: item.file.size, previewUrl: item.previewUrl }
          : null,
        pending: item.status,
        error: item.error,
      }));
    return pending.length ? [...saved, ...pending] : saved;
  }, [ready, state.messages, outbox, conversationId, uid]);

  const status = !conversationId ? "idle" : !ready ? "loading" : state.error ? "error" : "ready";

  return { messages, status, send, retry, discard: remove };
}
