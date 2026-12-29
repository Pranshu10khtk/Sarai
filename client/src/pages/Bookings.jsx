import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Loader from "../components/Loader.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";
import { getListingImageUrl } from "../utils/listingFilters.js";

export default function Bookings() {
  const { showSuccess, showError } = useFlash();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [pendingCancelId, setPendingCancelId] = useState(null);
  const [cancelling, setCancelling] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getBookings()
      .then((data) => {
        if (active) setBookings(data.bookings || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Could not load your bookings.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [showError]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pendingCancelId && !dialog.open) dialog.showModal();
    if (!pendingCancelId && dialog.open) dialog.close();
  }, [pendingCancelId]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const upcomingBookings = bookings.filter((b) => new Date(b.checkOut) >= today);
  const pastBookings = bookings.filter((b) => new Date(b.checkOut) < today);
  const visibleBookings = filter === "upcoming"
    ? upcomingBookings
    : filter === "past"
      ? pastBookings
      : bookings;

  const confirmCancel = async () => {
    if (!pendingCancelId) return;
    setCancelling(true);
    try {
      const data = await api.cancelBooking(pendingCancelId);
      setBookings((prev) => prev.filter((b) => b._id !== pendingCancelId));
      showSuccess(data.message || "Your booking has been cancelled.");
    } catch (err) {
      showError(err.message || "Could not cancel booking.");
    } finally {
      setCancelling(false);
      setPendingCancelId(null);
    }
  };

  return (
    <MainLayout title="Sarai — My Bookings">
      <main className="bookings-page">
        <header className="bookings-header">
          <div className="bookings-header-text">
            <span className="bookings-eyebrow">
              <i className="fa-solid fa-suitcase-rolling" /> Your Journeys
            </span>
            <h1>My Bookings</h1>
            <p className="bookings-subtitle">
              Manage your reservations, view stay details, and get ready for your travels.
            </p>
          </div>

          {bookings.length > 0 && (
            <div className="bookings-stats-strip">
              <div className="stat-pill">
                <span className="stat-pill-num">{bookings.length}</span>
                <span className="stat-pill-label">Total Stays</span>
              </div>
              <div className="stat-pill">
                <span className="stat-pill-num">{upcomingBookings.length}</span>
                <span className="stat-pill-label">Upcoming</span>
              </div>
              <div className="stat-pill">
                <span className="stat-pill-num">{pastBookings.length}</span>
                <span className="stat-pill-label">Past Trips</span>
              </div>
            </div>
          )}
        </header>

        {loading ? (
          <Loader label="Loading your bookings..." />
        ) : bookings.length === 0 ? (
          <section className="bookings-empty-card" aria-label="No bookings found">
            <div className="empty-icon-bubble"><i className="fa-solid fa-compass" /></div>
            <h2>No reservations yet</h2>
            <p>When you book a stay at Sarai, your itinerary, confirmation details, and check-in times will show up right here.</p>
            <div className="empty-actions">
              <Link to="/listings" className="btn btn-primary">
                <i className="fa-solid fa-magnifying-glass" /> Explore stays
              </Link>
              <Link to="/wishlist" className="btn btn-outline-primary">
                <i className="fa-regular fa-heart" /> View saved stays
              </Link>
            </div>
          </section>
        ) : (
          <>
            <nav className="bookings-nav-tabs" role="tablist" aria-label="Filter bookings by status">
              {[
                { key: "all", label: "All Trips", count: bookings.length },
                { key: "upcoming", label: "Upcoming", count: upcomingBookings.length },
                { key: "past", label: "Past Trips", count: pastBookings.length }
              ].map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={filter === tab.key}
                  className={`bookings-tab-btn ${filter === tab.key ? "is-active" : ""}`}
                  onClick={() => setFilter(tab.key)}
                >
                  <span>{tab.label}</span>
                  <span className="tab-count">{tab.count}</span>
                </button>
              ))}
            </nav>

            <div className="bookings-list">
              {visibleBookings.map((booking) => {
                const checkInDate = new Date(booking.checkIn);
                const checkOutDate = new Date(booking.checkOut);
                const nights = Math.max(1, Math.round((checkOutDate - checkInDate) / (1000 * 60 * 60 * 24)));
                const isPast = checkOutDate < today;
                const isActive = checkInDate <= today && checkOutDate >= today;

                let statusLabel = "Upcoming";
                let statusBadgeClass = "badge-upcoming";
                let statusIcon = "fa-regular fa-calendar-check";
                if (isActive) {
                  statusLabel = "Happening now";
                  statusBadgeClass = "badge-active";
                  statusIcon = "fa-solid fa-circle-dot fa-fade";
                } else if (isPast) {
                  statusLabel = "Completed";
                  statusBadgeClass = "badge-past";
                  statusIcon = "fa-solid fa-check";
                }

                return (
                  <article key={booking._id} className="trip-booking-card">
                    {booking.listing ? (
                      <>
                        <div className="trip-image-wrap">
                          <Link to={`/listings/${booking.listing._id}`} className="trip-image-link" aria-label={`View ${booking.listing.title}`}>
                            <img src={getListingImageUrl(booking.listing)} alt={booking.listing.title} loading="lazy" decoding="async" />
                          </Link>
                          <span className={`trip-status-badge ${statusBadgeClass}`}>
                            <i className={statusIcon} /> {statusLabel}
                          </span>
                          <span className="trip-nights-pill">
                            <i className="fa-solid fa-moon" /> {nights} {nights === 1 ? "night" : "nights"}
                          </span>
                        </div>

                        <div className="trip-card-content">
                          <div className="trip-main-info">
                            <div className="trip-title-row">
                              <div>
                                <h2 className="trip-title">
                                  <Link to={`/listings/${booking.listing._id}`}>{booking.listing.title}</Link>
                                </h2>
                                <p className="trip-location">
                                  <i className="fa-solid fa-location-dot" />{" "}
                                  {[booking.listing.location, booking.listing.country].filter(Boolean).join(", ") || "Location not provided"}
                                </p>
                              </div>
                              <div className="trip-price-box">
                                <span className="trip-price-label">Total amount</span>
                                <strong className="trip-price-value">
                                  &#8377; {booking.totalPrice ? Number(booking.totalPrice).toLocaleString("en-IN") : "0"}
                                </strong>
                              </div>
                            </div>

                            <div className="trip-schedule-grid">
                              <div className="trip-schedule-card">
                                <span className="schedule-label">Check-in</span>
                                <strong className="schedule-date">{checkInDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong>
                                <span className="schedule-sub">{checkInDate.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                              </div>

                              <div className="trip-schedule-separator" aria-hidden="true">
                                <i className="fa-solid fa-arrow-right-long" />
                              </div>

                              <div className="trip-schedule-card">
                                <span className="schedule-label">Check-out</span>
                                <strong className="schedule-date">{checkOutDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong>
                                <span className="schedule-sub">{checkOutDate.toLocaleDateString("en-IN", { weekday: "short" })}</span>
                              </div>

                              <div className="trip-guests-pill">
                                <i className="fa-solid fa-user-group" />
                                <span>{booking.guests} {booking.guests === 1 ? "Guest" : "Guests"}</span>
                              </div>
                            </div>
                          </div>

                          <div className="trip-card-actions-bar">
                            <span className="trip-booked-date">
                              {booking.createdAt && (
                                <>
                                  <i className="fa-regular fa-clock" /> Booked on{" "}
                                  {new Date(booking.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                                </>
                              )}
                            </span>

                            <div className="trip-actions-group">
                              <Link to={`/listings/${booking.listing._id}`} className="btn btn-outline-primary btn-sm">
                                <i className="fa-regular fa-eye" /> View details
                              </Link>
                              {!isPast ? (
                                <button
                                  type="button"
                                  className="btn btn-outline-danger btn-sm"
                                  onClick={() => setPendingCancelId(booking._id)}
                                >
                                  <i className="fa-regular fa-trash-can" /> Cancel
                                </button>
                              ) : (
                                <Link to={`/listings/${booking.listing._id}`} className="btn btn-primary btn-sm">
                                  <i className="fa-solid fa-rotate-right" /> Book again
                                </Link>
                              )}
                            </div>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="trip-unavailable-card">
                        <div className="trip-unavailable-icon"><i className="fa-solid fa-triangle-exclamation" /></div>
                        <div className="trip-unavailable-info">
                          <h3>Stay no longer available</h3>
                          <p>The host has unlisted this property, but your historical booking records remain intact.</p>
                          <div className="trip-unavailable-dates">
                            <span>
                              <strong>Dates:</strong>{" "}
                              {checkInDate.toLocaleDateString("en-IN", { day: "numeric", month: "short" })} &rarr;{" "}
                              {checkOutDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                            </span>
                            <span>
                              <strong>Total:</strong> &#8377; {booking.totalPrice ? Number(booking.totalPrice).toLocaleString("en-IN") : "0"}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </article>
                );
              })}

              {visibleBookings.length === 0 && (
                <div className="bookings-empty-filter">
                  <i className="fa-regular fa-calendar-xmark" />
                  <h3>No trips in this view</h3>
                  <p>Switch tabs to explore your other reservations or browse new destinations.</p>
                  <button type="button" className="btn btn-outline-primary btn-sm" onClick={() => setFilter("all")}>
                    Show all trips
                  </button>
                </div>
              )}
            </div>
          </>
        )}
      </main>

      <dialog
        ref={dialogRef}
        className="trip-cancel-dialog"
        aria-labelledby="trip-cancel-title"
        aria-describedby="trip-cancel-description"
        onCancel={(e) => { e.preventDefault(); setPendingCancelId(null); }}
        onClick={(e) => { if (e.target === dialogRef.current) setPendingCancelId(null); }}
      >
        <div className="trip-cancel-dialog-content">
          <span className="trip-cancel-dialog-icon" aria-hidden="true">
            <i className="fa-solid fa-triangle-exclamation" />
          </span>
          <p className="trip-cancel-dialog-eyebrow">Reservation update</p>
          <h2 id="trip-cancel-title">Cancel this booking?</h2>
          <p id="trip-cancel-description">
            Your reserved dates will become available again. Are you sure you want to continue?
          </p>
          <div className="trip-cancel-dialog-actions">
            <button type="button" className="trip-cancel-dialog-keep" onClick={() => setPendingCancelId(null)}>
              Keep booking
            </button>
            <button
              type="button"
              className="trip-cancel-dialog-confirm"
              disabled={cancelling}
              onClick={confirmCancel}
            >
              {cancelling ? "Cancelling..." : "Cancel booking"}
            </button>
          </div>
        </div>
      </dialog>
    </MainLayout>
  );
}
