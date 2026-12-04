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
import { findIncomingChats, unreadCounts } from "../utils/chatHelpers";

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

  // A new message from someone else pops up in the bottom-right corner, like a messenger.
  // Spotted by a chat's unread count going up (a brand-new chat counts too); what's already
  // unread when the page loads doesn't pop up. On wide screens the chat itself opens in the
  // dock (one already there stays as it is: minimized ones show their unread dot). On narrow
  // screens, where there's no dock, a small notice shows instead and opens the chat when
  // tapped. Nothing pops up on the Messages page, where the list already shows it.
  const [seenUnread, setSeenUnread] = useState({ uid: null, source: null, counts: null });
  const [notice, setNotice] = useState({ uid: null, conversationId: null });
  if (uid && status === "ready" && seenUnread.source !== conversations) {
    const firstLook = seenUnread.uid !== uid || !seenUnread.counts;
    const incoming = firstLook ? [] : findIncomingChats(seenUnread.counts, conversations, uid);
    setSeenUnread({ uid, source: conversations, counts: unreadCounts(conversations, uid) });
    if (incoming.length > 0 && !onMessagesPage) {
      if (isMobile) {
        setNotice({ uid, conversationId: incoming[0] });
      } else {
        const toOpen = incoming.filter((id) => !chats.some((chat) => chat.id === id));
        if (toOpen.length > 0) {
          updateChats((current) =>
            [...toOpen.map((id) => ({ id, minimized: false })), ...current].slice(0, MAX_OPEN_CHATS),
          );
        }
      }
    }
  }
  const noticeChat =
    notice.uid === uid && !onMessagesPage
      ? conversations.find((c) => c.id === notice.conversationId && (c.unread?.[uid] ?? 0) > 0)
      : undefined;
  const dismissNotice = useCallback(() => setNotice({ uid: null, conversationId: null }), []);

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
      noticeChat,
      dismissNotice,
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
      noticeChat,
      dismissNotice,
    ],
  );

  return (
    <ChatDockContext.Provider value={value}>
      {children}
    </ChatDockContext.Provider>
  );
}