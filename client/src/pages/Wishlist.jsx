import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import Loader from "../components/Loader.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";
import { getAverageRating, getListingImageUrl } from "../utils/listingFilters.js";

export default function Wishlist() {
  const { showError } = useFlash();
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    api.getWishlist()
      .then((data) => {
        if (active) setWishlist(data.wishlist || []);
      })
      .catch((err) => {
        if (active) showError(err.message || "Could not load wishlist.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [showError]);

  const handleRemove = async (listingId) => {
    try {
      const res = await api.toggleWishlist(listingId);
      if (!res.inWishlist) {
        setWishlist((prev) => prev.filter((item) => item._id !== listingId));
      }
    } catch (err) {
      showError(err.message || "Failed to remove from wishlist.");
    }
  };

  return (
    <MainLayout title="Sarai — My Wishlist">
      <main className="wishlist-page">
        <div className="wishlist-header">
          <h1>My Wishlist</h1>
          <p className="wishlist-subtitle">Your saved stays, all in one place</p>
        </div>

        {loading ? (
          <Loader label="Loading your saved stays..." />
        ) : wishlist.length === 0 ? (
          <div className="wishlist-empty">
            <i className="fa-regular fa-heart" />
            <h2>Your wishlist is empty</h2>
            <p>Found something you love? Click the heart icon on any listing to save it here.</p>
            <Link to="/listings" className="btn btn-primary">Explore Listings</Link>
          </div>
        ) : (
          <div className="popular-stays-grid wishlist-grid">
            {wishlist.map((listing) => {
              const avgRating = getAverageRating(listing.reviews);
              return (
                <article key={listing._id} className="stay-card">
                  <div className="stay-image-wrapper">
                    <Link to={`/listings/${listing._id}`} className="stay-image-link" aria-label={`View ${listing.title}`}>
                      <img src={getListingImageUrl(listing)} alt={listing.title} loading="lazy" decoding="async" />
                    </Link>
                    <button
                      className="favorite-btn is-active"
                      type="button"
                      aria-label={`Remove ${listing.title} from wishlist`}
                      aria-pressed="true"
                      onClick={() => handleRemove(listing._id)}
                    >
                      <i className="fa-solid fa-heart" />
                    </button>
                  </div>
                  <div className="stay-content">
                    <h3><Link to={`/listings/${listing._id}`} className="stay-title-link">{listing.title}</Link></h3>
                    <div className="stay-meta">
                      <span>
                        <i className="fa-solid fa-location-dot" />{" "}
                        {[listing.location, listing.country].filter(Boolean).join(", ") || "Location not provided"}
                      </span>
                      <span className="rating">
                        <i className="fa-solid fa-star" />{" "}
                        {avgRating != null ? `${avgRating.toFixed(1)} (${listing.reviews.length})` : "New"}
                      </span>
                    </div>
                    <div className="stay-price">
                      <strong>&#8377;{listing.price != null ? Number(listing.price).toLocaleString("en-IN") : "Price unavailable"}</strong>
                      {listing.price != null && <span> night</span>}
                    </div>
                    <div className="wishlist-card-actions">
                      <Link to={`/listings/${listing._id}`} className="btn btn-outline-primary btn-sm">View Details</Link>
                      <button
                        type="button"
                        className="btn btn-outline-danger btn-sm"
                        aria-label="Remove from wishlist"
                        onClick={() => handleRemove(listing._id)}
                      >
                        <i className="fa-regular fa-trash-can" /> Remove
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </MainLayout>
  );
}
