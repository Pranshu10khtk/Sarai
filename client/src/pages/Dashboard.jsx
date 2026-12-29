import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Loader from "../components/Loader.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";
import { getListingImageUrl } from "../utils/listingFilters.js";

export default function Dashboard() {
  const { showSuccess, showError } = useFlash();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getDashboard()
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) showError(err.message || "Could not load dashboard.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [showError]);

  const handleCancelBooking = async (bookingId) => {
    try {
      const res = await api.cancelBooking(bookingId);
      setData((prev) => ({
        ...prev,
        upcomingBookings: prev.upcomingBookings.filter((b) => b._id !== bookingId)
      }));
      showSuccess(res.message || "Your booking has been cancelled.");
    } catch (err) {
      showError(err.message || "Could not cancel booking.");
    }
  };

  const handleRemoveWishlist = async (listingId) => {
    try {
      const res = await api.toggleWishlist(listingId);
      if (!res.inWishlist) {
        setData((prev) => {
          const nextWishlist = prev.wishlist.filter((l) => l._id !== listingId);
          return { ...prev, wishlist: nextWishlist, wishlistCount: nextWishlist.length };
        });
      }
    } catch (err) {
      showError(err.message || "Could not update wishlist.");
    }
  };

  const hour = new Date().getHours();
  const greeting = hour < 12 ? "morning" : hour < 17 ? "afternoon" : "evening";

  return (
    <MainLayout title="Sarai — Dashboard">
      {loading || !data ? (
        <Loader label="Loading your dashboard..." />
      ) : (
        <main className="dashboard-page">
          <div className="dashboard-header">
            <div className="dashboard-welcome">
              <h1>Welcome back, {data.user?.username}</h1>
              <p className="dashboard-greeting">Good {greeting}! Here&apos;s what&apos;s happening with your trips.</p>
            </div>
            <div className="dashboard-stats">
              <div className="stat-card">
                <span className="stat-value">{data.upcomingBookings.length + data.pastBookings.length}</span>
                <span className="stat-label">Total Trips</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{data.upcomingBookings.length}</span>
                <span className="stat-label">Upcoming</span>
              </div>
              <div className="stat-card">
                <span className="stat-value">{data.wishlistCount}</span>
                <span className="stat-label">Saved Stays</span>
              </div>
              {data.isHost && (
                <div className="stat-card">
                  <span className="stat-value">{data.userListings.length}</span>
                  <span className="stat-label">Your Listings</span>
                </div>
              )}
            </div>
          </div>

          <div className="dashboard-grid">
            <section className="dashboard-section">
              <div className="section-header">
                <h2><i className="fa-solid fa-calendar-check" /> Upcoming Trips</h2>
                {data.upcomingBookings.length > 0 && <Link to="/user/bookings" className="view-all">View all</Link>}
              </div>

              {data.upcomingBookings.length === 0 ? (
                <div className="dashboard-empty">
                  <i className="fa-regular fa-calendar" />
                  <p>No upcoming trips</p>
                  <Link to="/listings" className="btn btn-primary btn-sm">Plan a Trip</Link>
                </div>
              ) : (
                <div className="booking-list">
                  {data.upcomingBookings.map((booking) => (
                    <article key={booking._id} className="booking-card dashboard-card">
                      {booking.listing && (
                        <>
                          <div className="booking-card-image">
                            <img src={getListingImageUrl(booking.listing)} alt={booking.listing.title} loading="lazy" />
                          </div>
                          <div className="booking-card-info">
                            <h3><Link to={`/listings/${booking.listing._id}`}>{booking.listing.title}</Link></h3>
                            <p className="booking-location">
                              <i className="fa-solid fa-location-dot" /> {booking.listing.location}, {booking.listing.country}
                            </p>
                            <dl className="booking-details">
                              <div><dt>Check-in</dt><dd>{new Date(booking.checkIn).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
                              <div><dt>Check-out</dt><dd>{new Date(booking.checkOut).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</dd></div>
                              <div><dt>Guests</dt><dd>{booking.guests}</dd></div>
                              <div><dt>Total</dt><dd>&#8377; {Number(booking.totalPrice || 0).toLocaleString("en-IN")}</dd></div>
                            </dl>
                          </div>
                          <div className="booking-card-actions">
                            <Link to={`/listings/${booking.listing._id}`} className="btn btn-outline-primary btn-sm">View Details</Link>
                            <button type="button" className="btn btn-outline-danger btn-sm" onClick={() => handleCancelBooking(booking._id)}>
                              Cancel
                            </button>
                          </div>
                        </>
                      )}
                    </article>
                  ))}
                </div>
              )}
            </section>

            <section className="dashboard-section">
              <div className="section-header">
                <h2><i className="fa-regular fa-heart" /> Saved Stays</h2>
                {data.wishlistCount > 0 && <Link to="/wishlist" className="view-all">View all</Link>}
              </div>

              {data.wishlistCount === 0 ? (
                <div className="dashboard-empty">
                  <i className="fa-regular fa-heart" />
                  <p>Nothing saved yet</p>
                  <Link to="/listings" className="btn btn-primary btn-sm">Explore Listings</Link>
                </div>
              ) : (
                <div className="wishlist-preview">
                  {data.wishlist.slice(0, 3).map((listing) => (
                    <article key={listing._id} className="stay-card wishlist-card">
                      <div className="stay-image-wrapper">
                        <img src={getListingImageUrl(listing)} alt={listing.title} loading="lazy" />
                        <button
                          className="favorite-btn is-active"
                          type="button"
                          aria-label={`Remove ${listing.title} from wishlist`}
                          aria-pressed="true"
                          onClick={() => handleRemoveWishlist(listing._id)}
                        >
                          <i className="fa-solid fa-heart" />
                        </button>
                      </div>
                      <div className="stay-content">
                        <h4><Link to={`/listings/${listing._id}`} className="stay-title-link">{listing.title}</Link></h4>
                        <p className="stay-location">
                          <i className="fa-solid fa-location-dot" /> {[listing.location, listing.country].filter(Boolean).join(", ")}
                        </p>
                        <div className="stay-price">
                          <strong>&#8377;{listing.price != null ? Number(listing.price).toLocaleString("en-IN") : "Price unavailable"}</strong>{" "}
                          <span>night</span>
                        </div>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </div>

          {data.isHost ? (
            <section className="dashboard-section host-section" id="host-dashboard">
              <div className="section-header">
                <h2><i className="fa-solid fa-house-chimney" /> Your Listings</h2>
                <Link to="/listings/new" className="btn btn-primary">Add New Listing</Link>
              </div>
              <div className="listings-preview">
                {data.userListings.map((listing) => (
                  <article key={listing._id} className="stay-card">
                    <div className="stay-image-wrapper">
                      <img src={getListingImageUrl(listing)} alt={listing.title} loading="lazy" />
                    </div>
                    <div className="stay-content">
                      <h4>{listing.title}</h4>
                      <p className="stay-location">
                        <i className="fa-solid fa-location-dot" /> {[listing.location, listing.country].filter(Boolean).join(", ")}
                      </p>
                      <div className="stay-price">
                        <strong>&#8377;{Number(listing.price || 0).toLocaleString("en-IN")}</strong> <span>night</span>
                      </div>
                    </div>
                    <div className="listing-card-actions">
                      <Link to={`/listings/${listing._id}/edit`} className="btn btn-outline-primary btn-sm">Edit</Link>
                      <Link to={`/listings/${listing._id}`} className="btn btn-primary btn-sm">View</Link>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ) : (
            <section className="dashboard-section become-host" id="host-dashboard">
              <div className="host-promo">
                <i className="fa-solid fa-house-chimney" />
                <h3>Want to become a Host?</h3>
                <p>List your space on Sarai and start earning. It&apos;s free to list and you&apos;re in control.</p>
                <Link to="/listings/new" className="btn btn-primary">Become a Host</Link>
              </div>
            </section>
          )}
        </main>
      )}
    </MainLayout>
  );
}
