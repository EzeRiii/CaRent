import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ChatDockContext } from "./ChatDockContext";
import { useAuth } from "../hooks/useAuth";
import { useConversations } from "../hooks/useConversations";
import { MAX_OPEN_CHATS, MOBILE_QUERY } from "../constants/chatDock";
import { ROUTES, buildPath } from "../constants/routePaths";

function subscribeToScreenSize(onChange) {
  const media = window.matchMedia(MOBILE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
}
const getIsMobile = () => window.matchMedia(MOBILE_QUERY).matches;

const NO_CHATS = [];

// Holds the open chat windows and the Chats panel. Put it inside the router and AuthProvider.
export default function ChatDockProvider({ children }) {
  const navigate = useNavigate();
  const { pathname, search, hash } = useLocation();
  const { user } = useAuth();
  const uid = user?.uid;
  const { conversations, unreadCount, status } = useConversations();
  const isMobile = useSyncExternalStore(
    subscribeToScreenSize,
    getIsMobile,
    () => false,
  );

  // On phones and on the Messages page, chats open full screen instead of docking
  const onMessagesPage =
    pathname === ROUTES.INBOX || pathname.startsWith(`${ROUTES.INBOX}/`);
  const fullPageMode = isMobile || onMessagesPage;

  // The last page that wasn't Messages, so Minimize can take the user back to it
  const lastPageRef = useRef(ROUTES.BROWSE);
  useEffect(() => {
    if (!onMessagesPage) lastPageRef.current = `${pathname}${search}${hash}`;
  }, [onMessagesPage, pathname, search, hash]);

  // chats: [{ id, minimized }]. The first one is shown rightmost.
  // Stored with the user's id so a different login never sees someone else's chats.
  const [dock, setDock] = useState({ uid: null, chats: NO_CHATS });
  const [panelOpen, setPanelOpen] = useState(false);
  const chats = dock.uid === uid ? dock.chats : NO_CHATS;

  const updateChats = useCallback(
    (change) => {
      setDock((prev) => ({
        uid,
        chats: change(prev.uid === uid ? prev.chats : NO_CHATS),
      }));
    },
    [uid],
  );

  // A new message from someone else pops their chat up in the bottom-right corner, like a
  // messenger. Spotted by a chat's unread count going up (a brand-new chat counts too).
  // What's already unread when the page loads doesn't pop up. Not on phones or the Messages
  // page (no dock there), and a chat already in the dock stays as it is (minimized ones show
  // their unread dot).
  const [seenUnread, setSeenUnread] = useState({ uid: null, source: null, counts: null });
  if (uid && status === "ready" && seenUnread.source !== conversations) {
    const counts = Object.fromEntries(conversations.map((c) => [c.id, c.unread?.[uid] ?? 0]));
    const firstLook = seenUnread.uid !== uid || !seenUnread.counts;
    const incoming = firstLook
      ? []
      : conversations
          .filter((c) => counts[c.id] > (seenUnread.counts[c.id] ?? 0))
          .map((c) => c.id)
          .filter((id) => !chats.some((chat) => chat.id === id));
    setSeenUnread({ uid, source: conversations, counts });
    if (incoming.length > 0 && !fullPageMode) {
      updateChats((current) =>
        [...incoming.map((id) => ({ id, minimized: false })), ...current].slice(0, MAX_OPEN_CHATS),
      );
    }
  }

  // Puts a chat in the dock, open, as the rightmost window
  const addToDock = useCallback(
    (conversationId) => {
      updateChats((current) =>
        [
          { id: conversationId, minimized: false },
          ...current.filter((chat) => chat.id !== conversationId),
        ].slice(0, MAX_OPEN_CHATS),
      );
    },
    [updateChats],
  );

  const openChat = useCallback(
    (conversationId) => {
      setPanelOpen(false);
      if (fullPageMode) {
        navigate(buildPath.chat(conversationId));
        return;
      }
      addToDock(conversationId);
    },
    [fullPageMode, navigate, addToDock],
  );

  // From the full Messages page: shrink the chat into the dock and go back to browsing
  const minimizeToDock = useCallback(
    (conversationId) => {
      addToDock(conversationId);
      navigate(lastPageRef.current);
    },
    [addToDock, navigate],
  );

  const closeChat = useCallback(
    (conversationId) => {
      updateChats((current) =>
        current.filter((chat) => chat.id !== conversationId),
      );
    },
    [updateChats],
  );

  const toggleMinimize = useCallback(
    (conversationId) => {
      updateChats((current) =>
        current.map((chat) =>
          chat.id === conversationId
            ? { ...chat, minimized: !chat.minimized }
            : chat,
        ),
      );
    },
    [updateChats],
  );

  const togglePanel = useCallback(() => setPanelOpen((open) => !open), []);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  const value = useMemo(
    () => ({
      conversations,
      unreadCount,
      status,
      chats,
      fullPageMode,
      canDock: !isMobile,
      panelOpen,
      openChat,
      minimizeToDock,
      closeChat,
      toggleMinimize,
      togglePanel,
      closePanel,
    }),
    [
      conversations,
      unreadCount,
      status,
      chats,
      fullPageMode,
      isMobile,
      panelOpen,
      openChat,
      minimizeToDock,
      closeChat,
      toggleMinimize,
      togglePanel,
      closePanel,
    ],
  );

  return (
    <ChatDockContext.Provider value={value}>
      {children}
    </ChatDockContext.Provider>
  );
}