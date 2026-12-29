import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";

export default function Navbar({ isLandingPage = false }) {
  const { user, logout } = useAuth();
  const { showSuccess, showError } = useFlash();
  const location = useLocation();
  const navigate = useNavigate();

  const [profileOpen, setProfileOpen] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const profileRef = useRef(null);

  const isListingsActive = location.pathname.startsWith("/listings");

  useEffect(() => {
    setProfileOpen(false);
    setMobileOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    document.body.style.overflow = mobileOpen ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [mobileOpen]);

  useEffect(() => {
    const onDocClick = (event) => {
      if (profileRef.current && !profileRef.current.contains(event.target)) {
        setProfileOpen(false);
      }
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        setMobileOpen(false);
      }
    };
    document.addEventListener("click", onDocClick);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("click", onDocClick);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const handleLogout = async () => {
    try {
      const data = await logout();
      setProfileOpen(false);
      setMobileOpen(false);
      showSuccess(data?.message || "You have been logged out successfully.");
      navigate("/listings");
    } catch (err) {
      showError(err.message || "Could not log out.");
    }
  };

  return (
    <>
      <nav className={`sarai-navbar ${isLandingPage ? "sarai-landing-navbar" : ""}`} aria-label="Main navigation">
        <div className="sarai-navbar-inner">
          <div className="sarai-navbar-left">
            <Link className="sarai-navbar-brand" to="/" aria-label="Sarai home">
              <span className="sarai-navbar-brand-icon" aria-hidden="true">
                <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d="M3.5 21L11.5 8L16.5 16L19.5 11.5L24.5 21H3.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                  <path d="M11.5 8L14 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                  <circle cx="20.5" cy="7" r="2" fill="currentColor" />
                </svg>
              </span>
              <span className="sarai-navbar-brand-text">SARAI</span>
            </Link>
            {!isLandingPage && (
              <div className="sarai-navbar-nav">
                <Link className={`sarai-navbar-link ${isListingsActive ? "is-active" : ""}`} to="/listings">
                  Explore
                </Link>
              </div>
            )}
          </div>

          <div className="sarai-navbar-right">
            {isLandingPage && (
              <Link className="sarai-navbar-link sarai-landing-nav-link" to="/listings">
                Explore
              </Link>
            )}

            {user ? (
              <>
                <Link className="sarai-navbar-host-link" to="/listings/new" aria-label="Become a Host">
                  {!isLandingPage && <i className="fa-solid fa-handshake" aria-hidden="true" />}
                  <span>Become a Host</span>
                </Link>
                <div className="sarai-navbar-profile" ref={profileRef}>
                  <button
                    className="sarai-navbar-profile-btn"
                    type="button"
                    aria-haspopup="true"
                    aria-expanded={profileOpen}
                    aria-label="Open account menu"
                    onClick={(e) => {
                      e.stopPropagation();
                      setProfileOpen((prev) => !prev);
                    }}
                  >
                    <i className="fa-solid fa-bars sarai-navbar-profile-bars" aria-hidden="true" />
                    <span className="sarai-navbar-profile-avatar" aria-hidden="true">
                      <i className="fa-regular fa-circle-user" />
                    </span>
                  </button>
                  {profileOpen && (
                    <div className="sarai-navbar-dropdown" role="menu">
                      <div className="sarai-navbar-dropdown-header">
                        <strong>{user.username}</strong>
                        <span>{user.email}</span>
                      </div>
                      <Link className="sarai-navbar-dropdown-link" to="/listings" role="menuitem">
                        <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                        <span>Explore stays</span>
                      </Link>
                      <Link className="sarai-navbar-dropdown-link" to="/user/dashboard" role="menuitem">
                        <i className="fa-solid fa-gauge" aria-hidden="true" />
                        <span>My Dashboard</span>
                      </Link>
                      <Link className="sarai-navbar-dropdown-link" to="/user/bookings" role="menuitem">
                        <i className="fa-regular fa-calendar-check" aria-hidden="true" />
                        <span>My Bookings</span>
                      </Link>
                      <Link className="sarai-navbar-dropdown-link" to="/wishlist" role="menuitem">
                        <i className="fa-regular fa-heart" aria-hidden="true" />
                        <span>Wishlist</span>
                      </Link>
                      <Link className="sarai-navbar-dropdown-link" to="/user/dashboard#host-dashboard" role="menuitem">
                        <i className="fa-solid fa-house-chimney" aria-hidden="true" />
                        <span>Host Dashboard</span>
                      </Link>
                      <button
                        type="button"
                        className="sarai-navbar-dropdown-link sarai-navbar-dropdown-logout"
                        role="menuitem"
                        onClick={handleLogout}
                      >
                        <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                        <span>Log out</span>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link className="sarai-navbar-host-link" to="/listings/new" aria-label="Become a Host">
                  {!isLandingPage && <i className="fa-solid fa-handshake" aria-hidden="true" />}
                  <span>Become a Host</span>
                </Link>
                <Link className="sarai-navbar-login-link" to="/user/login">
                  {isLandingPage ? "Login" : "Log in"}
                </Link>
                <Link className="sarai-navbar-join-link" to="/user/signup">
                  {isLandingPage ? "Join SARAI" : "Join Sarai"}
                </Link>

                <button
                  className={`sarai-navbar-mobile-toggle ${isLandingPage ? "sarai-landing-hamburger" : ""}`}
                  type="button"
                  aria-label="Open menu"
                  aria-expanded={mobileOpen}
                  onClick={() => setMobileOpen(true)}
                >
                  {isLandingPage ? (
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden="true">
                      <line x1="3" y1="6.5" x2="21" y2="6.5" />
                      <line x1="3" y1="12" x2="21" y2="12" />
                      <line x1="3" y1="17.5" x2="21" y2="17.5" />
                    </svg>
                  ) : (
                    <>
                      <i className="fa-solid fa-bars sarai-navbar-profile-bars" aria-hidden="true" />
                      <span className="sarai-navbar-profile-avatar" aria-hidden="true">
                        <i className="fa-regular fa-circle-user" />
                      </span>
                    </>
                  )}
                </button>
              </>
            )}
          </div>
        </div>
      </nav>

      {mobileOpen && (
        <div className={`sarai-mobile-menu ${isLandingPage ? "sarai-landing-mobile-menu" : ""}`}>
          <div className="sarai-mobile-menu-backdrop" onClick={() => setMobileOpen(false)} />
          <nav className="sarai-mobile-menu-panel" aria-label="Mobile navigation">
            <div className="sarai-mobile-menu-header">
              <button
                className="sarai-mobile-menu-close"
                type="button"
                aria-label="Close menu"
                onClick={() => setMobileOpen(false)}
              >
                {isLandingPage ? (
                  <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                    <line x1="6" y1="6" x2="18" y2="18" />
                    <line x1="18" y1="6" x2="6" y2="18" />
                  </svg>
                ) : (
                  <i className="fa-solid fa-xmark" aria-hidden="true" />
                )}
              </button>
            </div>
            <div className="sarai-mobile-menu-links">
              <Link className="sarai-mobile-menu-link" to="/">
                <i className="fa-solid fa-house" aria-hidden="true" />
                <span>Home</span>
              </Link>
              <Link className="sarai-mobile-menu-link" to="/listings">
                <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
                <span>{isLandingPage ? "Explore Stays" : "Explore stays"}</span>
              </Link>
              <Link className="sarai-mobile-menu-link" to="/listings/new">
                <i className="fa-solid fa-handshake" aria-hidden="true" />
                <span>Become a Host</span>
              </Link>
              {isLandingPage && (
                <Link className="sarai-mobile-menu-link" to="/about">
                  <i className="fa-regular fa-compass" aria-hidden="true" />
                  <span>About SARAI</span>
                </Link>
              )}
              {user ? (
                <>
                  <Link className="sarai-mobile-menu-link" to="/user/dashboard">
                    <i className="fa-solid fa-gauge" aria-hidden="true" />
                    <span>My Dashboard</span>
                  </Link>
                  <Link className="sarai-mobile-menu-link" to="/user/bookings">
                    <i className="fa-regular fa-calendar-check" aria-hidden="true" />
                    <span>My Bookings</span>
                  </Link>
                  <button
                    type="button"
                    className="sarai-mobile-menu-link sarai-navbar-dropdown-logout"
                    onClick={handleLogout}
                  >
                    <i className="fa-solid fa-arrow-right-from-bracket" aria-hidden="true" />
                    <span>Log out</span>
                  </button>
                </>
              ) : (
                <>
                  <Link className="sarai-mobile-menu-link" to="/user/login">
                    <i className="fa-solid fa-arrow-right-to-bracket" aria-hidden="true" />
                    <span>{isLandingPage ? "Login" : "Log in"}</span>
                  </Link>
                  <Link className="sarai-mobile-menu-link sarai-mobile-menu-join" to="/user/signup">
                    <i className="fa-solid fa-user-plus" aria-hidden="true" />
                    <span>{isLandingPage ? "Join SARAI" : "Join Sarai"}</span>
                  </Link>
                </>
              )}
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
