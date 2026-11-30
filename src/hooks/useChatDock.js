import { useContext } from "react";
import { ChatDockContext } from "../context/ChatDockContext";

export function useChatDock() {
  const context = useContext(ChatDockContext);
  if (!context) {
    throw new Error("useChatDock must be used inside <ChatDockProvider>");
  }
  return context;
}