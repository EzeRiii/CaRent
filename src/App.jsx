import { useEffect } from "react";
import { matchPath, useLocation } from "react-router-dom";
import AppRouter from "./routes/AppRouter";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import SkipLink from "./components/layout/SkipLink";
import ChatDock from "./components/chat/ChatDock/ChatDock";
import NewMessageNotice from "./components/chat/NewMessageNotice/NewMessageNotice";
import BookingsProvider from "./context/BookingsProvider";
import ChatDockProvider from "./context/ChatDockProvider";
import LoginPromptProvider from "./context/LoginPromptProvider";
import { ROUTES } from "./constants/routePaths";

const HIDE_NAVBAR_ON = [ROUTES.LOGIN, ROUTES.REGISTER];
const SHOW_FOOTER_ON = [ROUTES.HOME, ROUTES.BROWSE, ROUTES.SAVED, ROUTES.CREATE_LISTING];

// Tab title for each route, so tabs and history entries are tell-apart-able
const PAGE_TITLES = [
  [ROUTES.HOME, "Borrow a car from a neighbor"],
  [ROUTES.BROWSE, "Browse cars"],
  [ROUTES.LOGIN, "Log in"],
  [ROUTES.REGISTER, "Create your account"],
  [ROUTES.LISTING, "Car details"],
  [ROUTES.CREATE_LISTING, "List your car"],
  [ROUTES.EDIT_LISTING, "Edit listing"],
  [ROUTES.MY_LISTINGS, "My listings"],
  [ROUTES.SAVED, "Saved cars"],
  [ROUTES.BOOKINGS, "Bookings"],
  [ROUTES.SETTINGS, "Settings"],
  [ROUTES.INBOX, "Messages"],
  [ROUTES.CHAT, "Messages"],
  [ROUTES.PROFILE, "Your profile"],
  [ROUTES.EDIT_PROFILE, "Edit profile"],
  [ROUTES.USER_PROFILE, "Profile"],
];

function titleFor(pathname) {
  const match = PAGE_TITLES.find(([path]) => matchPath({ path, end: true }, pathname));
  return match ? match[1] : "Page not found";
}

export default function App() {
  const { pathname } = useLocation();

  useEffect(() => {
    const title = titleFor(pathname);
    document.title = pathname === ROUTES.HOME ? `CaRent · ${title}` : `${title} · CaRent`;
  }, [pathname]);

  const showNavbar = !HIDE_NAVBAR_ON.includes(pathname);

  return (
    <LoginPromptProvider>
      <SkipLink />
      <BookingsProvider>
        <ChatDockProvider>
          <div className={pathname.startsWith(`${ROUTES.INBOX}/`) ? "chat-route" : undefined}>
            {showNavbar && <Navbar />}
            <AppRouter />
            {SHOW_FOOTER_ON.includes(pathname) && <Footer />}
          </div>
          <ChatDock />
          <NewMessageNotice />
        </ChatDockProvider>
      </BookingsProvider>
    </LoginPromptProvider>
  );
}