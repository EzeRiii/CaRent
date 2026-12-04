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

export default function Navbar() {
  const { user, logout } = useAuth();
  const { requireLogin } = useLoginPrompt();
  const { pendingRequests } = useBookings();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const avatarRef = useRef(null);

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
    setOpen(false);
    if (requiresLogin && !requireLogin(message)) e.preventDefault();
  };

  const handleAvatarClick = () => {
    setMenuOpen((o) => !o);
  };

  const handleLogout = async () => {
    setMenuOpen(false);
    setOpen(false);
    await logout();
    navigate(ROUTES.HOME);
  };

  const initial = (user?.name || user?.email || '?').charAt(0).toUpperCase();

  return (
    <header className="navbar">
      <div className="navbar-inner">
        <Link to={ROUTES.HOME} className="navbar-brand" aria-label="CaRent home" onClick={() => setOpen(false)}>
          <Logo size={36} />
        </Link>

        <button
          className="navbar-toggle"
          onClick={() => setOpen((o) => !o)}
          aria-label={open ? 'Close menu' : 'Open menu'}
          aria-expanded={open}
        >
          {open ? <FiX size={24} /> : <FiMenu size={24} />}
        </button>

        <nav className={`navbar-menu ${open ? 'is-open' : ''}`}>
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
                  onClick={() => setOpen(false)}
                >
                  Log in
                </Link>
                <Link
                  to={ROUTES.REGISTER}
                  className="navbar-btn navbar-btn-solid"
                  onClick={() => setOpen(false)}
                >
                  Create account
                </Link>
              </>
            )}

            <MessengerButton onNavigate={() => setOpen(false)} />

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
                      setOpen(false);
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