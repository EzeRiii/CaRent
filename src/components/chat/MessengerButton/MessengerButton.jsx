import { useEffect, useRef } from "react";
import { Link } from "react-router-dom";
import { MdChatBubbleOutline } from "react-icons/md";
import ChatsPanel from "../ChatsPanel/ChatsPanel";
import { useAuth } from "../../../hooks/useAuth";
import { useChatDock } from "../../../hooks/useChatDock";
import { useLoginPrompt } from "../../../hooks/useLoginPrompt";
import { ROUTES } from "../../../constants/routePaths";
import styles from "./MessengerButton.module.css";

const LOGIN_MESSAGE = "Log in to view your messages.";

// onNavigate: lets the navbar close its mobile menu.
// inBar: the icon in the top bar next to ☰ on narrow screens. Narrow screens always open the
// full Messages page, so this one never opens the Chats panel.
export default function MessengerButton({ onNavigate, inBar = false }) {
  const { user } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { unreadCount, fullPageMode, panelOpen, togglePanel, closePanel } =
    useChatDock();
  const wrapperRef = useRef(null);

  // Close the panel on outside click or Esc. Only the button that shows the panel listens:
  // the navbar has a second Messages button (inBar), and if it listened too, every click,
  // even one on a chat in the panel, would count as "outside" and close the panel.
  const showsPanel = Boolean(user) && !fullPageMode && !inBar;
  useEffect(() => {
    if (!panelOpen || !showsPanel) return;

    function handleClick(e) {
      if (!wrapperRef.current?.contains(e.target)) closePanel();
    }
    function handleKey(e) {
      if (e.key === "Escape") closePanel();
    }

    document.addEventListener("mousedown", handleClick);
    document.addEventListener("keydown", handleKey);
    return () => {
      document.removeEventListener("mousedown", handleClick);
      document.removeEventListener("keydown", handleKey);
    };
  }, [panelOpen, showsPanel, closePanel]);

  const label =
    unreadCount > 0 ? `Messages, ${unreadCount} unread` : "Messages";
  const content = (
    <>
      <MdChatBubbleOutline size={22} aria-hidden="true" />
      <span className={styles.label}>Messages</span>
      {unreadCount > 0 && (
        <span className={styles.badge} aria-hidden="true">
          {unreadCount > 9 ? "9+" : unreadCount}
        </span>
      )}
    </>
  );

  const buttonClass = `${styles.button} ${inBar ? styles.bar : ""}`;

  // Guests get the login popup, like the other navbar links
  if (!user) {
    return (
      <button
        type="button"
        className={buttonClass}
        aria-label="Messages"
        onClick={() => {
          onNavigate?.();
          requireLogin(LOGIN_MESSAGE);
        }}
      >
        {content}
      </button>
    );
  }

  // Phones and the Messages page: full screen
  if (fullPageMode || inBar) {
    return (
      <Link
        to={ROUTES.INBOX}
        className={buttonClass}
        aria-label={label}
        onClick={onNavigate}
      >
        {content}
      </Link>
    );
  }

  return (
    <div className={styles.wrapper} ref={wrapperRef}>
      <button
        type="button"
        className={`${styles.button} ${panelOpen ? styles.active : ""}`}
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={panelOpen}
        onClick={togglePanel}
      >
        {content}
      </button>
      {panelOpen && <ChatsPanel />}
    </div>
  );
}