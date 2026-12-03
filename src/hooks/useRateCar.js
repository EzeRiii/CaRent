import { useCallback, useState } from "react";
import { useAuth } from "./useAuth";
import { useConversation } from "./useConversation";
import { buildConversationId } from "../services/messageService";
import { removeRating, saveRating } from "../services/ratingService";
import { LOAD_STATUS } from "../constants/loadStatus";

// car: the listing being viewed ({ id, owner_id, ... }).
export function useRateCar(car) {
  const { user } = useAuth();
  const isOwner = Boolean(user) && user.uid === car.owner_id;

  // A renter can rate once they have messaged the owner about this car
  const chatId = user && !isOwner ? buildConversationId(car.id, user.uid) : null;
  const { conversation, status: chatStatus } = useConversation(chatId);
  const hasChatted = Boolean(conversation?.lastMessage);
  const checking = Boolean(chatId) && chatStatus === LOAD_STATUS.LOADING;

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  // Resolves to the new { avg_rating, rating_count }, or null if it failed
  const run = useCallback(async (action) => {
    setSaving(true);
    setError("");
    try {
      return await action();
    } catch (err) {
      setError(err.message);
      return null;
    } finally {
      setSaving(false);
    }
  }, []);

  const submit = useCallback(
    (values) => run(() => saveRating(car.id, user, values)),
    [run, car.id, user],
  );
  const remove = useCallback(
    () => run(() => removeRating(car.id, user.uid)),
    [run, car.id, user],
  );
  const clearError = useCallback(() => setError(""), []);

  return { isOwner, hasChatted, checking, saving, error, submit, remove, clearError };
}