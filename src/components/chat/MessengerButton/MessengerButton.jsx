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

// onNavigate: lets the navbar close its mobile menu
export default function MessengerButton({ onNavigate }) {
  const { user } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { unreadCount, fullPageMode, panelOpen, togglePanel, closePanel } =
    useChatDock();
  const wrapperRef = useRef(null);

  // Close the panel on outside click or Esc
  useEffect(() => {
    if (!panelOpen) return;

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
  }, [panelOpen, closePanel]);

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

  // Guests get the login popup, like the other navbar links
  if (!user) {
    return (
      <button
        type="button"
        className={styles.button}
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
  if (fullPageMode) {
    return (
      <Link
        to={ROUTES.INBOX}
        className={styles.button}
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