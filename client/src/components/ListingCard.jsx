import { useState } from "react";
import { Link } from "react-router-dom";
import { getAverageRating, getDisplayPrice, getListingImageUrl } from "../utils/listingFilters.js";

export default function ListingCard({
  listing,
  isSaved = false,
  onToggleSave,
  includeTax = false,
  children
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const imageUrl = getListingImageUrl(listing);
  const avgRating = getAverageRating(listing.reviews);
  const displayPrice = getDisplayPrice(listing, includeTax);
  const locationLabel = [listing.location, listing.country].filter(Boolean).join(", ") || "Location not provided";

  const handleFavClick = (event) => {
    event.preventDefault();
    event.stopPropagation();
    onToggleSave?.(listing._id);
  };

  return (
    <Link to={`/listings/${listing._id}`} className="stay-card-link" aria-label={`View ${listing.title}`}>
      <article
        className="stay-card"
        data-listing-card
        data-listing-id={listing._id}
      >
        <div className="stay-image-wrapper">
          {!imgFailed && imageUrl ? (
            <img
              src={imageUrl}
              alt={listing.title}
              loading="lazy"
              decoding="async"
              onError={() => setImgFailed(true)}
            />
          ) : null}
          <div
            className="stay-image-placeholder"
            style={{ display: imgFailed || !imageUrl ? "flex" : "none" }}
            aria-hidden="true"
          >
            <i className="fa-regular fa-image" />
          </div>
          {onToggleSave && (
            <button
              className={`favorite-btn ${isSaved ? "is-active" : ""}`}
              type="button"
              aria-label={isSaved ? `Remove ${listing.title} from wishlist` : `Save ${listing.title} to wishlist`}
              aria-pressed={isSaved}
              onClick={handleFavClick}
            >
              <i className={`fa-${isSaved ? "solid" : "regular"} fa-heart`} aria-hidden="true" />
            </button>
          )}
        </div>
        <div className="stay-content">
          <h3>{listing.title}</h3>
          <div className="stay-meta">
            <span>
              <i className="fa-solid fa-location-dot" aria-hidden="true" /> {locationLabel}
            </span>
            <span className="rating">
              <i className="fa-solid fa-star" aria-hidden="true" />{" "}
              {avgRating != null ? `${avgRating.toFixed(1)} (${listing.reviews.length})` : "New"}
            </span>
          </div>
          <div className="stay-price">
            <strong>
              {displayPrice != null
                ? `₹${displayPrice.toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
                : "Price unavailable"}
            </strong>
            {displayPrice != null && <span> night</span>}
            {includeTax && displayPrice != null && (
              <small className="d-block text-muted" style={{ fontSize: "0.75rem" }}>
                {listing.taxApplicable ? `Includes ${Number(listing.taxRate) || 0}% tax` : "No tax added"}
              </small>
            )}
          </div>
          {children}
        </div>
      </article>
    </Link>
  );
}
