import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";

const SEARCH_MESSAGES = {
  dates: "Search filters SARAI stays by destination or stay name. You can pick check-in and check-out dates on each stay page when booking.",
  travelers: "Search filters SARAI stays by destination or stay name. Guest count is selected directly on each stay page when reserving."
};

export default function Home() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [activeNote, setActiveNote] = useState(null);
  const searchCardRef = useRef(null);

  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === "Escape") setActiveNote(null);
    };
    const onClick = (event) => {
      if (searchCardRef.current && !searchCardRef.current.contains(event.target)) {
        setActiveNote(null);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("click", onClick);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onClick);
    };
  }, []);

  const handleSubmit = (event) => {
    event.preventDefault();
    const trimmed = query.trim();
    navigate(trimmed ? `/listings?q=${encodeURIComponent(trimmed)}` : "/listings");
  };

  const toggleNote = (kind) => {
    setActiveNote((prev) => (prev === kind ? null : kind));
  };

  return (
    <MainLayout isLandingPage title="Sarai — Your Next Stay, Made Simple">
      <main className="sarai-landing">
        <div className="sarai-landing-palm sarai-landing-palm--left" aria-hidden="true">
          <svg viewBox="0 0 360 300" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M-20 10 C45 35, 115 65, 175 118 C115 92, 52 72, -20 62 Z" fill="currentColor" />
            <path d="M-15 58 C65 68, 148 92, 224 148 C145 128, 65 112, -15 112 Z" fill="currentColor" />
            <path d="M-10 108 C75 104, 168 122, 255 182 C164 160, 74 152, -10 162 Z" fill="currentColor" />
            <path d="M-10 162 C68 152, 145 168, 218 228 C138 202, 65 198, -10 214 Z" fill="currentColor" />
            <path d="M22 -12 C90 25, 150 68, 198 112 C136 72, 76 34, 22 -12 Z" fill="currentColor" />
          </svg>
        </div>
        <div className="sarai-landing-palm sarai-landing-palm--right" aria-hidden="true">
          <svg viewBox="0 0 360 300" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M380 10 C315 35, 245 65, 185 118 C245 92, 308 72, 380 62 Z" fill="currentColor" />
            <path d="M375 58 C295 68, 212 92, 136 148 C215 128, 295 112, 375 112 Z" fill="currentColor" />
            <path d="M370 108 C285 104, 192 122, 105 182 C196 160, 286 152, 370 162 Z" fill="currentColor" />
            <path d="M370 162 C292 152, 215 168, 142 228 C222 202, 295 198, 370 214 Z" fill="currentColor" />
          </svg>
        </div>

        <section className="sarai-landing-hero" aria-labelledby="sarai-landing-hero-title">
          <div className="sarai-landing-container">
            <h1 id="sarai-landing-hero-title" className="sarai-landing-hero-title">
              Your Next Stay, Made Simple.
            </h1>
            <p className="sarai-landing-hero-subtitle">
              Discover comfortable stays, explore unique accommodations, and find your place away from home.
            </p>
            <div className="sarai-landing-hero-actions">
              <Link to="/listings" className="sarai-landing-btn sarai-landing-btn-primary">
                Explore Stays
              </Link>
              <Link to="/listings/new" className="sarai-landing-btn sarai-landing-btn-secondary">
                Become a Host
              </Link>
            </div>
          </div>
        </section>

        <section className="sarai-landing-search-section" aria-label="Search accommodations">
          <div className="sarai-landing-container">
            <div className="sarai-landing-search-card" ref={searchCardRef}>
              <form className="sarai-landing-search-form" role="search" onSubmit={handleSubmit}>
                <div className="sarai-landing-field sarai-landing-field--location">
                  <label className="sarai-landing-field-label" htmlFor="sarai-landing-location">Location</label>
                  <div className="sarai-landing-field-control">
                    <span className="sarai-landing-field-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M12 21s-6.5-5.35-6.5-11a6.5 6.5 0 1 1 13 0c0 5.65-6.5 11-6.5 11Z" />
                        <circle cx="12" cy="10" r="2.25" />
                      </svg>
                    </span>
                    <input
                      id="sarai-landing-location"
                      className="sarai-landing-field-input"
                      type="search"
                      name="q"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder="Search for a destination"
                      autoComplete="off"
                    />
                  </div>
                </div>

                <div className="sarai-landing-field sarai-landing-field--dates">
                  <span className="sarai-landing-field-label" id="sarai-landing-dates-label">Dates</span>
                  <button
                    type="button"
                    className="sarai-landing-field-trigger"
                    aria-labelledby="sarai-landing-dates-label sarai-landing-dates-value"
                    aria-expanded={activeNote === "dates"}
                    aria-controls="sarai-landing-search-note"
                    onClick={() => toggleNote("dates")}
                  >
                    <span className="sarai-landing-field-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3.5" y="4.5" width="17" height="16" rx="2.5" />
                        <path d="M8 2.5v4M16 2.5v4M3.5 9.5h17" />
                        <path d="M8.5 13.5h2M13.5 13.5h2M8.5 17h2" />
                      </svg>
                    </span>
                    <span id="sarai-landing-dates-value" className="sarai-landing-field-placeholder">Add your dates</span>
                  </button>
                </div>

                <div className="sarai-landing-field sarai-landing-field--travelers">
                  <span className="sarai-landing-field-label" id="sarai-landing-travelers-label">Travelers</span>
                  <button
                    type="button"
                    className="sarai-landing-field-trigger"
                    aria-labelledby="sarai-landing-travelers-label sarai-landing-travelers-value"
                    aria-expanded={activeNote === "travelers"}
                    aria-controls="sarai-landing-search-note"
                    onClick={() => toggleNote("travelers")}
                  >
                    <span className="sarai-landing-field-icon" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
                        <rect x="3.5" y="4" width="17" height="16" rx="2.5" />
                        <circle cx="12" cy="10" r="2.5" />
                        <path d="M7.5 18a4.5 4.5 0 0 1 9 0" />
                      </svg>
                    </span>
                    <span id="sarai-landing-travelers-value">2 Adults, 1 Room</span>
                  </button>
                </div>

                <div className="sarai-landing-search-submit-wrap">
                  <button type="submit" className="sarai-landing-search-btn">Search</button>
                </div>
              </form>

              {activeNote && (
                <div id="sarai-landing-search-note" className="sarai-landing-search-note" role="status">
                  <span className="sarai-landing-search-note-text">{SEARCH_MESSAGES[activeNote]}</span>
                  <button
                    type="button"
                    className="sarai-landing-search-note-close"
                    aria-label="Dismiss search note"
                    onClick={() => setActiveNote(null)}
                  >
                    &times;
                  </button>
                </div>
              )}

              <div className="sarai-landing-search-footer">
                <div className="sarai-landing-popular">
                  <span className="sarai-landing-popular-label">Popular Searches</span>
                  <span className="sarai-landing-popular-dot" aria-hidden="true">&bull;</span>
                  <div className="sarai-landing-chips">
                    {["Goa", "Manali", "Jaipur", "Udaipur"].map((city) => (
                      <Link key={city} to={`/listings?q=${encodeURIComponent(city)}`} className="sarai-landing-chip">
                        {city}
                      </Link>
                    ))}
                  </div>
                </div>

                <Link to="/listings?filters=open#listings-filters" className="sarai-landing-advanced-link">
                  Advanced Search
                </Link>
              </div>
            </div>
          </div>
        </section>

        <section className="sarai-landing-categories" aria-labelledby="sarai-landing-categories-heading">
          <div className="sarai-landing-container">
            <div className="sarai-landing-section-header">
              <h2 id="sarai-landing-categories-heading" className="sarai-landing-section-title">Choose Your Stay</h2>
              <span className="sarai-landing-section-rule" aria-hidden="true" />
            </div>

            <div className="sarai-landing-category-grid">
              <Link to="/listings" className="sarai-landing-category-card sarai-landing-category-card--yellow" aria-label="Explore Artistic Homes on SARAI">
                <div className="sarai-landing-category-head">
                  <h3 className="sarai-landing-category-title">
                    <span className="sarai-landing-category-highlight sarai-landing-category-highlight--yellow">Artistic Homes</span>
                  </h3>
                  <span className="sarai-landing-category-arrow" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                    </svg>
                  </span>
                </div>
                <div className="sarai-landing-category-visual">
                  <div className="sarai-landing-pastel sarai-landing-pastel--yellow" aria-hidden="true">
                    <svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <ellipse cx="148" cy="52" rx="112" ry="30" fill="#FEF29C" />
                      <ellipse cx="152" cy="126" rx="134" ry="52" fill="#FEF08A" />
                      <ellipse cx="110" cy="184" rx="95" ry="26" fill="#FEF5B4" />
                    </svg>
                  </div>
                  <img
                    src="/images/category-artistic-homes.png"
                    alt="Architectural residence with stacked minimalist cubes and glowing windows"
                    className="sarai-landing-category-img"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </Link>

              <Link to="/listings" className="sarai-landing-category-card sarai-landing-category-card--lavender" aria-label="Explore Cozy Retreats on SARAI">
                <div className="sarai-landing-category-head">
                  <h3 className="sarai-landing-category-title">
                    <span className="sarai-landing-category-highlight sarai-landing-category-highlight--lavender">Cozy Retreats</span>
                  </h3>
                  <span className="sarai-landing-category-arrow" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                    </svg>
                  </span>
                </div>
                <div className="sarai-landing-category-visual">
                  <div className="sarai-landing-pastel sarai-landing-pastel--lavender" aria-hidden="true">
                    <svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <polygon points="56,36 270,36 292,208 24,208 42,130 28,118" fill="#E6DDFC" />
                    </svg>
                  </div>
                  <img
                    src="/images/category-cozy-retreats.png"
                    alt="Cozy timber shingle cabin cottage with warm windows and wooden chairs"
                    className="sarai-landing-category-img"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </Link>

              <Link to="/listings" className="sarai-landing-category-card sarai-landing-category-card--mint" aria-label="Explore Luxury Stays on SARAI">
                <div className="sarai-landing-category-head">
                  <h3 className="sarai-landing-category-title">
                    <span className="sarai-landing-category-highlight sarai-landing-category-highlight--mint">Luxury Stays</span>
                  </h3>
                  <span className="sarai-landing-category-arrow" aria-hidden="true">
                    <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M3.5 8h9M9 4.5 12.5 8 9 11.5" />
                    </svg>
                  </span>
                </div>
                <div className="sarai-landing-category-visual">
                  <div className="sarai-landing-pastel sarai-landing-pastel--mint" aria-hidden="true">
                    <svg viewBox="0 0 320 220" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <ellipse cx="144" cy="118" rx="116" ry="88" fill="#BDF4D1" />
                      <circle cx="222" cy="150" r="64" fill="#CCF7DC" />
                    </svg>
                  </div>
                  <img
                    src="/images/category-luxury-stays.png"
                    alt="Modern luxury resort villa glowing warmly at dusk beside a pool"
                    className="sarai-landing-category-img sarai-landing-category-img--wide"
                    loading="eager"
                    decoding="async"
                  />
                </div>
              </Link>
            </div>
          </div>
        </section>

        <section className="sarai-landing-why" aria-labelledby="sarai-landing-why-heading">
          <div className="sarai-landing-container">
            <div className="sarai-landing-section-header">
              <h2 id="sarai-landing-why-heading" className="sarai-landing-section-title">Why SARAI?</h2>
              <span className="sarai-landing-section-rule" aria-hidden="true" />
            </div>

            <div className="sarai-landing-why-grid">
              <article className="sarai-landing-why-card">
                <div className="sarai-landing-why-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <circle cx="11" cy="11" r="7" />
                    <path d="m20 20-3.5-3.5" />
                    <path d="M8.5 11.5 11 9l2.5 2.5" />
                  </svg>
                </div>
                <h3 className="sarai-landing-why-title">Easy Discovery</h3>
                <p className="sarai-landing-why-desc">
                  Explore accommodations and find a stay that suits your preferences.
                </p>
              </article>

              <article className="sarai-landing-why-card">
                <div className="sarai-landing-why-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
                    <path d="M8 3v4M16 3v4M3.5 9.5h17" />
                    <path d="m9 15 2 2 4-4" />
                  </svg>
                </div>
                <h3 className="sarai-landing-why-title">Simple Booking</h3>
                <p className="sarai-landing-why-desc">
                  Enjoy a straightforward accommodation booking experience.
                </p>
              </article>

              <article className="sarai-landing-why-card">
                <div className="sarai-landing-why-icon" aria-hidden="true">
                  <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 10.5 12 4l8 6.5V19a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 19v-8.5Z" />
                    <path d="M9.5 20.5v-5.5a2.5 2.5 0 0 1 5 0v5.5" />
                  </svg>
                </div>
                <h3 className="sarai-landing-why-title">Host Opportunities</h3>
                <p className="sarai-landing-why-desc">
                  Showcase your property and connect with travelers.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}
