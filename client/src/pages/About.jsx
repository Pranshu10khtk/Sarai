import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";

export default function About() {
  return (
    <MainLayout title="Sarai — About Us">
      <main className="about-page">
        <section className="about-hero">
          <div className="about-hero-badge">
            <span className="badge-icon" aria-hidden="true">
              <svg viewBox="0 0 28 28" fill="none" xmlns="http://www.w3.org/2000/svg" width="16" height="16">
                <path d="M3.5 21L11.5 8L16.5 16L19.5 11.5L24.5 21H3.5Z" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M11.5 8L14 12" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                <circle cx="20.5" cy="7" r="2" fill="currentColor" />
              </svg>
            </span>
            <span>About Sarai Project</span>
          </div>
          <h1 className="about-hero-title">Timeless Hospitality for the Modern Traveler</h1>
          <p className="about-hero-subtitle">
            Inspired by the historic <em>Sarai</em>—ancient waystations that offered rest, warmth, and fellowship
            along historic travel routes.
          </p>

          <div className="about-stats-grid">
            <div className="about-stat-card">
              <span className="stat-number">100%</span>
              <span className="stat-title">Transparent Pricing</span>
              <span className="stat-sub">Real-time tax toggling &amp; zero hidden charges</span>
            </div>
            <div className="about-stat-card">
              <span className="stat-number">6+</span>
              <span className="stat-title">Curated Stay Types</span>
              <span className="stat-sub">Villas, heritage homes, cabins, &amp; apartments</span>
            </div>
            <div className="about-stat-card">
              <span className="stat-number">Live</span>
              <span className="stat-title">Interactive Maps</span>
              <span className="stat-sub">Precise geographic discovery powered by Mapbox</span>
            </div>
            <div className="about-stat-card">
              <span className="stat-number">Direct</span>
              <span className="stat-title">Host Connection</span>
              <span className="stat-sub">Empowering local homeowners &amp; guests alike</span>
            </div>
          </div>
        </section>

        <section className="about-section about-story-section">
          <div className="story-grid">
            <div className="story-content">
              <span className="section-kicker"><i className="fa-solid fa-compass" /> Our Origin &amp; Mission</span>
              <h2>Why We Built Sarai</h2>
              <p>
                <strong>Sarai</strong> was built to make travel more personal by helping people discover unique,
                comfortable, and authentic stays instead of ordinary hotel rooms.
                We believe the best journeys come from places that feel special.
              </p>
              <div className="story-values">
                <div className="value-item">
                  <i className="fa-solid fa-seedling" />
                  <div>
                    <strong>Cultural Roots</strong>
                    <p>Honoring the traditional spirit of warmth, shelter, and community connection.</p>
                  </div>
                </div>
                <div className="value-item">
                  <i className="fa-solid fa-handshake" />
                  <div>
                    <strong>Mutual Respect</strong>
                    <p>Fostering honest relationships between hosts and travelers through transparent reviews.</p>
                  </div>
                </div>
              </div>
            </div>
            <div className="story-card-visual">
              <div className="visual-card">
                <div className="visual-card-header">
                  <i className="fa-solid fa-quote-left" />
                  <span>The Sarai Philosophy</span>
                </div>
                <blockquote className="visual-quote">
                  &ldquo;Wherever you wander, a Sarai should feel like coming home to open doors, warm tea, and quiet comfort.&rdquo;
                </blockquote>
                <div className="visual-highlight-box">
                  <div className="highlight-item"><i className="fa-solid fa-shield-halved" /><span>Verified host listings</span></div>
                  <div className="highlight-item"><i className="fa-solid fa-bolt" /><span>Instant conflict-free booking</span></div>
                  <div className="highlight-item"><i className="fa-solid fa-heart" /><span>One-click wishlist curation</span></div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section className="about-section about-features-section">
          <div className="section-header-center">
            <span className="section-kicker"><i className="fa-solid fa-wand-magic-sparkles" /> Crafted with Care</span>
            <h2>Core Features That Power Sarai</h2>
            <p>Every feature has been meticulously crafted to provide seamless utility for both guests and property hosts.</p>
          </div>

          <div className="features-grid">
            <div className="feature-card">
              <div className="feature-icon-wrap icon-teal"><i className="fa-solid fa-magnifying-glass-location" /></div>
              <h3>Smart Search &amp; Filtering</h3>
              <p>Filter stays by category (Hotels, Houses, Cabins, Apartments), nightly price ranges, and toggle real-time tax inclusion with instant client-side updates.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrap icon-emerald"><i className="fa-solid fa-map-location-dot" /></div>
              <h3>Interactive Mapbox Exploration</h3>
              <p>Visual geographic discovery with street, satellite, and terrain layers. Locate stays relative to city centers, iconic lakes, and quiet neighborhoods.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrap icon-amber"><i className="fa-regular fa-calendar-check" /></div>
              <h3>Reliable Trip Reservations</h3>
              <p>Automated booking validation that detects date overlaps, calculates precise nightly pricing, and organizes your upcoming and past trips in one unified dashboard.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrap icon-rose"><i className="fa-regular fa-heart" /></div>
              <h3>Wishlist Curation</h3>
              <p>Save favorite stays with instant optimistic feedback. Access your curated collection anytime from your personal profile or dedicated wishlist page.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrap icon-indigo"><i className="fa-solid fa-house-chimney-user" /></div>
              <h3>Host Empowerment Studio</h3>
              <p>A human-friendly listing creator with multi-photo upload, live guest card previews, and dedicated hosting dashboards to oversee reservations and earnings.</p>
            </div>
            <div className="feature-card">
              <div className="feature-icon-wrap icon-sky"><i className="fa-regular fa-comment-dots" /></div>
              <h3>Transparent Community Feedback</h3>
              <p>Verified ratings and genuine guest notes with 5-star scoring criteria, helping future guests book with complete peace of mind.</p>
            </div>
          </div>
        </section>

        <section className="about-section about-tech-section">
          <div className="section-header-center">
            <span className="section-kicker"><i className="fa-solid fa-code" /> Engineering &amp; Architecture</span>
            <h2>Built with Modern Web Technologies</h2>
            <p>Sarai leverages robust, production-grade open-source technologies to deliver high reliability, speed, and security.</p>
          </div>

          <div className="tech-stack-pills">
            <div className="tech-pill"><i className="fa-brands fa-react" /><span>React.js &amp; Vite</span></div>
            <div className="tech-pill"><i className="fa-brands fa-node-js" /><span>Node.js &amp; Express</span></div>
            <div className="tech-pill"><i className="fa-solid fa-database" /><span>MongoDB Atlas &amp; Mongoose</span></div>
            <div className="tech-pill"><i className="fa-solid fa-cloud-arrow-up" /><span>Cloudinary Asset Storage</span></div>
            <div className="tech-pill"><i className="fa-solid fa-map" /><span>Mapbox GL JS</span></div>
            <div className="tech-pill"><i className="fa-solid fa-id-badge" /><span>Passport.js Local Auth</span></div>
            <div className="tech-pill"><i className="fa-solid fa-shield-cat" /><span>Connect-Mongo Sessions</span></div>
            <div className="tech-pill"><i className="fa-brands fa-bootstrap" /><span>Bootstrap &amp; Modern CSS</span></div>
          </div>
        </section>

        <section className="about-cta-banner">
          <div className="cta-inner">
            <h2>Experience Sarai Today</h2>
            <p>Whether you&apos;re looking for your next serene getaway or ready to share your space as a host, we&apos;re glad you&apos;re here.</p>
            <div className="cta-buttons">
              <Link to="/listings" className="btn btn-primary cta-btn">
                <i className="fa-solid fa-magnifying-glass" /> Explore all stays
              </Link>
              <Link to="/listings/new" className="btn btn-outline-light cta-btn">
                <i className="fa-solid fa-house-chimney" /> Become a host
              </Link>
            </div>
          </div>
        </section>
      </main>
    </MainLayout>
  );
}
