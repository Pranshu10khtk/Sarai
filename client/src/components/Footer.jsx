import { Link } from "react-router-dom";

function SaraiLogoIcon() {
  return (
    <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path d="M3.5 21L11.5 8L16.5 16L19.5 11.5L24.5 21H3.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M11.5 8L14 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="20.5" cy="7" r="2" fill="currentColor" />
    </svg>
  );
}

function SocialLinks() {
  return (
    <>
      <a href="https://x.com/PRANSHU62133924" className="sarai-footer-social-btn" aria-label="X" target="_blank" rel="noopener noreferrer">
        <i className="fa-brands fa-x-twitter" aria-hidden="true" />
      </a>
      <a href="https://www.instagram.com/pranahu_khtk?fqnt=aW56NHJxbHY0dmN6" className="sarai-footer-social-btn" aria-label="Instagram" target="_blank" rel="noopener noreferrer">
        <i className="fa-brands fa-instagram" aria-hidden="true" />
      </a>
      <a href="https://www.linkedin.com/in/pranshu-khatik-4118b53b2/" className="sarai-footer-social-btn" aria-label="LinkedIn" target="_blank" rel="noopener noreferrer">
        <i className="fa-brands fa-linkedin-in" aria-hidden="true" />
      </a>
    </>
  );
}

export default function Footer({ isLandingPage = false }) {
  if (isLandingPage) {
    return (
      <footer className="sarai-landing-footer" role="contentinfo">
        <div className="sarai-landing-footer-inner">
          <div className="sarai-landing-footer-brand">
            <Link to="/" className="sarai-landing-footer-logo" aria-label="Sarai Home">
              <span className="sarai-landing-footer-logo-icon" aria-hidden="true">
                <SaraiLogoIcon />
              </span>
              <span className="sarai-landing-footer-name">SARAI</span>
            </Link>
            <p className="sarai-landing-footer-desc">Discover &bull; Stay &bull; Explore</p>
          </div>

          <nav className="sarai-landing-footer-nav sarai-landing-footer-social-nav" aria-label="Footer and social links">
            <div className="sarai-footer-social">
              <SocialLinks />
            </div>
            <Link to="/about" className="sarai-landing-footer-link">About Us</Link>
          </nav>
        </div>

        <div className="sarai-landing-footer-bottom">
          <p className="sarai-landing-footer-copy">&copy; 2026 SARAI. All rights reserved.</p>
        </div>
      </footer>
    );
  }

  return (
    <footer className="sarai-site-footer" role="contentinfo">
      <div className="sarai-footer-main">
        <div className="sarai-footer-brand">
          <Link to="/" className="sarai-footer-logo" aria-label="Sarai Home">
            <span className="sarai-footer-logo-icon" aria-hidden="true">
              <SaraiLogoIcon />
            </span>
            <span className="sarai-footer-brand-name">SARAI</span>
          </Link>
          <p className="sarai-footer-tagline">Discover &bull; Stay &bull; Explore</p>
        </div>

        <nav className="sarai-footer-social" aria-label="Social media links">
          <SocialLinks />
        </nav>
      </div>

      <hr className="sarai-footer-divider" aria-hidden="true" />

      <div className="sarai-footer-bottom">
        <p className="sarai-footer-copyright">&copy; 2026 Sarai. All rights reserved.</p>
        <nav className="sarai-footer-legal" aria-label="Legal terms and policy links">
          <Link to="/about" className="sarai-footer-nav-link">About Us</Link>
        </nav>
      </div>

      <div className="sarai-footer-leaf-decor" aria-hidden="true">
        <svg viewBox="0 0 140 140" fill="none" xmlns="http://www.w3.org/2000/svg">
          <path d="M125 125 C100 100, 75 65, 65 20" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" />
          <path d="M65 20 C70 34, 84 38, 88 33 C93 28, 83 19, 65 20 Z" fill="currentColor" />
          <path d="M78 50 C90 57, 103 53, 105 45 C107 38, 93 38, 78 50 Z" fill="currentColor" />
          <path d="M88 75 C103 81, 116 73, 116 65 C116 57, 103 61, 88 75 Z" fill="currentColor" />
          <path d="M100 100 C114 104, 126 96, 125 88 C124 81, 111 86, 100 100 Z" fill="currentColor" />
          <path d="M69 36 C55 45, 51 58, 57 63 C64 67, 69 54, 69 36 Z" fill="currentColor" />
          <path d="M81 63 C66 72, 64 85, 71 89 C78 93, 82 80, 81 63 Z" fill="currentColor" />
          <path d="M92 90 C78 99, 78 110, 86 114 C94 118, 95 105, 92 90 Z" fill="currentColor" />
        </svg>
      </div>
    </footer>
  );
}
