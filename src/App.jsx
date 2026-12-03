import { useLocation } from "react-router-dom";
import AppRouter from "./routes/AppRouter";
import Navbar from "./components/layout/Navbar";
import Footer from "./components/layout/Footer";
import ChatDock from "./components/chat/ChatDock/ChatDock";
import ChatDockProvider from "./context/ChatDockProvider";
import LoginPromptProvider from "./context/LoginPromptProvider";
import { ROUTES } from "./constants/routePaths";

const HIDE_NAVBAR_ON = [ROUTES.LOGIN, ROUTES.REGISTER];
const SHOW_FOOTER_ON = [ROUTES.HOME, ROUTES.BROWSE, ROUTES.SAVED, ROUTES.CREATE_LISTING];

export default function App() {
  const { pathname } = useLocation();
  const showNavbar = !HIDE_NAVBAR_ON.includes(pathname);

  return (
    <LoginPromptProvider>
      <ChatDockProvider>
        <div className={pathname.startsWith(`${ROUTES.INBOX}/`) ? "chat-route" : undefined}>
          {showNavbar && <Navbar />}
          <AppRouter />
          {SHOW_FOOTER_ON.includes(pathname) && <Footer />}
        </div>
        <ChatDock />
      </ChatDockProvider>
    </LoginPromptProvider>
  );
}