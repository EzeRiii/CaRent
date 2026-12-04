import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { MdOpenInFull, MdSearch } from "react-icons/md";
import ChatAvatar from "../ChatAvatar/ChatAvatar";
import FilterChip from "../../cars/FilterChip/FilterChip";
import { useAuth } from "../../../hooks/useAuth";
import { useChatDock } from "../../../hooks/useChatDock";
import { useLiveCars } from "../../../hooks/useLiveCars";
import { usePublicProfiles } from "../../../hooks/usePublicProfiles";
import { LOAD_STATUS } from "../../../constants/loadStatus";
import { ROUTES } from "../../../constants/routePaths";
import { formatChatTime, getChatCar, getChatPerson, getOtherPerson } from "../../../utils/chatHelpers";
import styles from "./ChatsPanel.module.css";

const TAB = { ALL: "all", UNREAD: "unread" };

// The dropdown under the navbar icon: a quick list of chats.
export default function ChatsPanel() {
  const { user } = useAuth();
  const { conversations, status, openChat, closePanel } = useChatDock();
  const [tab, setTab] = useState(TAB.ALL);
  const [search, setSearch] = useState("");
  const liveCars = useLiveCars(conversations.map((chat) => chat.carId));
  const profiles = usePublicProfiles(conversations.map((chat) => getOtherPerson(chat, user.uid).id));
  const personFor = (chat) => getChatPerson(chat, user.uid, profiles[getOtherPerson(chat, user.uid).id]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return conversations.filter((chat) => {
      if (tab === TAB.UNREAD && !((chat.unread?.[user.uid] ?? 0) > 0)) {
        return false;
      }
      if (!term) return true;
      const name = getChatPerson(chat, user.uid, profiles[getOtherPerson(chat, user.uid).id]).name;
      return [name, getChatCar(chat, liveCars[chat.carId]).model, chat.lastMessage].some((text) =>
        (text ?? "").toLowerCase().includes(term),
      );
    });
  }, [conversations, liveCars, profiles, tab, search, user.uid]);

  let list;
  if (status === LOAD_STATUS.LOADING) {
    list = <p className={styles.note}>Loading chats…</p>;
  } else if (status === LOAD_STATUS.ERROR) {
    list = <p className={styles.note}>Couldn&apos;t load your chats.</p>;
  } else if (visible.length === 0) {
    list = (
      <p className={styles.note}>
        {conversations.length === 0
          ? "No chats yet. Message an owner from a listing."
          : "No chats match."}
      </p>
    );
  } else {
    list = (
      <ul className={styles.list}>
        {visible.map((chat) => {
          const person = personFor(chat);
          const unread = (chat.unread?.[user.uid] ?? 0) > 0;
          const mine = chat.lastSenderId === user.uid;
          return (
            <li key={chat.id}>
              <button
                type="button"
                className={styles.row}
                onClick={() => openChat(chat.id)}
              >
                <ChatAvatar name={person.name} photoUrl={person.photoUrl} size={48} />
                <span className={styles.rowText}>
                  <span className={styles.name}>{person.name}</span>
                  <span
                    className={`${styles.preview} ${unread ? styles.unread : ""}`}
                  >
                    {getChatCar(chat, liveCars[chat.carId]).model} · {mine ? "You: " : ""}
                    {chat.lastMessage}
                  </span>
                </span>
                <span className={styles.meta}>
                  <span className={styles.time}>
                    {formatChatTime(chat.lastMessageAt)}
                  </span>
                  {unread && (
                    <span className={styles.dot} role="img" aria-label="Unread" />
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    );
  }

  return (
    <div className={styles.panel} role="dialog" aria-label="Chats">
      <header className={styles.header}>
        <h2 className={styles.title}>Chats</h2>
        <Link
          to={ROUTES.INBOX}
          className={styles.iconButton}
          aria-label="Open Messages in full screen"
          title="Open in full screen"
          onClick={closePanel}
        >
          <MdOpenInFull size={18} aria-hidden="true" />
        </Link>
      </header>

      <label className={styles.search}>
        <MdSearch size={20} aria-hidden="true" />
        <input
          type="search"
          name="chat-search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search chats"
          aria-label="Search chats"
          autoComplete="off"
        />
      </label>

      <div className={styles.tabs} role="group" aria-label="Show">
        <FilterChip
          label="All"
          selected={tab === TAB.ALL}
          onClick={() => setTab(TAB.ALL)}
        />
        <FilterChip
          label="Unread"
          selected={tab === TAB.UNREAD}
          onClick={() => setTab(TAB.UNREAD)}
        />
      </div>

      <div className={styles.body}>{list}</div>

      <footer className={styles.footer}>
        <Link to={ROUTES.INBOX} className={styles.seeAll} onClick={closePanel}>
          See all in Messages
        </Link>
      </footer>
    </div>
  );
}