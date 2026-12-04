import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { FiMenu, FiX, FiLogOut, FiSettings } from 'react-icons/fi';
import MessengerButton from '../chat/MessengerButton/MessengerButton';
import { useAuth } from '../../hooks/useAuth';
import { useBookings } from '../../hooks/useBookings';
import { useLoginPrompt } from '../../hooks/useLoginPrompt';
import { ROUTES } from '../../constants/routePaths';
import Logo from '../brand/Logo';
import './Navbar.css';

const NAV_LINKS = [
  { to: ROUTES.BROWSE, label: 'Browse' },
  { to: ROUTES.SAVED, label: 'Saved', requiresLogin: true, message: 'Log in to see your saved cars.' },
  { to: ROUTES.BOOKINGS, label: 'Bookings', requiresLogin: true, message: 'Log in to see your bookings.' },
  { to: ROUTES.PROFILE, label: 'Profile', requiresLogin: true, message: 'Log in to view your profile.' },
];

// The ☰ menu shows below this width (Navbar.css)
const COLLAPSED_QUERY = '(max-width: 860px)';
const HOVER_CLOSE_DELAY_MS = 250; // time to move the pointer from the button into the menu

export default function Navbar() {
  const { user, logout } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { pendingRequests } = useBookings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const avatarRef = useRef(null);
  // With a mouse, pointing at ☰ opens the menu and moving away closes it. A click pins it open.
  const openedByHover = useRef(false);
  const closeTimer = useRef(null);
  useEffect(() => () => clearTimeout(closeTimer.current), []);

  const isMouseOnCollapsedBar = (e) =>
    e.pointerType === 'mouse' && window.matchMedia(COLLAPSED_QUERY).matches;

  const handleHoverStart = (e) => {
    if (!isMouseOnCollapsedBar(e)) return;
    clearTimeout(closeTimer.current);
    if (!open) {
      openedByHover.current = true;
      setOpen(true);
    }
  };

  const handleHoverEnd = (e) => {
    if (!isMouseOnCollapsedBar(e) || !openedByHover.current) return;
    clearTimeout(closeTimer.current);
    closeTimer.current = setTimeout(() => {
      openedByHover.current = false;
      setOpen(false);
    }, HOVER_CLOSE_DELAY_MS);
  };

  const handleToggleClick = () => {
    clearTimeout(closeTimer.current);
    if (openedByHover.current) {
      openedByHover.current = false; // it was open from hovering: the click keeps it open
      return;
    }
    setOpen((o) => !o);
  };

  const closeMenu = () => {
    clearTimeout(closeTimer.current);
    openedByHover.current = false;
    setOpen(false);
  };

  // Close the avatar dropdown when clicking outside it
  useEffect(() => {
    const onClick = (e) => {
      if (avatarRef.current && !avatarRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onClick);
    return () => document.removeEventListener('mousedown', onClick);
  }, []);

  // Guests get the login popup instead of navigating
  const guard = (e, requiresLogin, message) => {
    closeMenu();
    if (requiresLogin && !requireLogin(message)) e.preventDefault();
  };

  const handleAvatarClick = () => {
    setMenuOpen((o) => !o);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    closeMenu();
    await logout();
    navigate(ROUTES.HOME);
  };

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={ROUTES.HOME} className="navbar-brand" aria-label="CaRent home" onClick={closeMenu}>
          <Logo size={36} />
        </Link>

        {/* On narrow screens Messages sits here, next to ☰, instead of inside the menu */}
        <div className="navbar-bar-messages">
          <MessengerButton inBar onNavigate={closeMenu} />
        </div>

        <button
          className="navbar-toggle"
          onClick={handleToggleClick}
          onPointerEnter={handleHoverStart}
          onPointerLeave={handleHoverEnd}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>

        <nav
          className={`navbar-menu ${open ? 'is-open' : ''}`}
          onPointerEnter={handleHoverStart}
          onPointerLeave={handleHoverEnd}
        >
          <ul className="navbar-links">
            {NAV_LINKS.map(({ to, label, requiresLogin, message }) => (
              <li key={to}>
                <NavLink
                  to={to}
                  end={to === ROUTES.BROWSE}
                  onClick={(e) => guard(e, requiresLogin, message)}
                  className={({ isActive }) => `navbar-link ${isActive ? 'is-active' : ''}`}
                >
                  {label}
                  {to === ROUTES.BOOKINGS && user && pendingRequests > 0 && (
                    <span className="navbar-badge" role="img" aria-label={`${pendingRequests} new requests`}>
                      {pendingRequests > 9 ? '9+' : pendingRequests}
                    </span>
                  )}
                </NavLink>
              </li>
            ))}
          </ul>

          <div className="navbar-actions">
            <Link
              to={ROUTES.CREATE_LISTING}
              className="navbar-create"
              onClick={(e) => guard(e, true, 'Log in to list your car.')}
            >
              Create listing
            </Link>

            {!user && (
              <>
                <Link
                  to={ROUTES.LOGIN}
                  className="navbar-btn navbar-btn-outline"
                  onClick={closeMenu}
                >
                  Log in
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="navbar-btn navbar-btn-solid"
                  onClick={closeMenu}
                >
                  Create account
                </Link>
              </>
            )}

            <div className="navbar-menu-messages">
              <MessengerButton onNavigate={closeMenu} />
            </div>

            {user && (
            <div className="navbar-avatar-wrap" ref={avatarRef}>
              <button
                className="navbar-avatar"
                onClick={handleAvatarClick}
                aria-label="Your account"
                aria-expanded={menuOpen}
              >
                {user.photo_url ? (
                  <img className="navbar-avatar-img" src={user.photo_url} alt="" />
                ) : (
                  initial
                )}
              </button>

              {user && menuOpen && (
                <div className="navbar-dropdown">
                  <div className="navbar-dropdown-info">
                    <strong>{user.name || 'Account'}</strong>
                    <span>{user.email}</span>
                  </div>
                  <Link
                    to={ROUTES.SETTINGS}
                    className="navbar-dropdown-item"
                    onClick={() => {
                      setMenuOpen(false);
                      closeMenu();
                    }}
                  >
                    <FiSettings size={16} /> Settings
                  </Link>
                  <button className="navbar-dropdown-item" onClick={handleLogout}>
                    <FiLogOut size={16} /> Log out
                  </button>
                </div>
              )}
            </div>
            )}
          </div>
        </nav>
      </div>
    </header>
  );
}