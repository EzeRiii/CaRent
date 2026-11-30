import { useCallback, useState } from "react";
import { useAuth } from "./useAuth";
import { useChatDock } from "./useChatDock";
import { useLoginPrompt } from "./useLoginPrompt";
import { openConversation } from "../services/messageService";

const LOGIN_MESSAGE = "Log in to message this owner.";

export function useStartChat() {
  const { user } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { openChat } = useChatDock();
  const [starting, setStarting] = useState(false);
  const [error, setError] = useState("");

  const startChat = useCallback(
    async (car) => {
      if (!requireLogin(LOGIN_MESSAGE)) return;

      setStarting(true);
      setError("");
      try {
        const conversation = await openConversation(car, user);
        openChat(conversation.id); // docked window on desktop, full page on phones
      } catch (err) {
        setError(err.message);
      } finally {
        setStarting(false);
      }
    },
    [user, requireLogin, openChat],
  );

  return { startChat, starting, error };
}