import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import PhotoGallery from "../components/PhotoGallery.jsx";
import BookingForm from "../components/BookingForm.jsx";
import ReviewsSection from "../components/ReviewsSection.jsx";
import ListingMap from "../components/ListingMap.jsx";
import Loader from "../components/Loader.jsx";
import ErrorPage from "./ErrorPage.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";

export default function ListingDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { defaultImageUrl } = useConfig();
  const { showSuccess, showError } = useFlash();

  const [listing, setListing] = useState(null);
  const [isOwner, setIsOwner] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [errorStatus, setErrorStatus] = useState(null);
  const [actionStatus, setActionStatus] = useState("");
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setErrorStatus(null);
    api.getListing(id)
      .then((data) => {
        if (!active) return;
        setListing(data.listing);
        setIsOwner(Boolean(data.isOwner));
        setIsSaved(Boolean(data.inWishlist));
      })
      .catch((err) => {
        if (!active) return;
        setErrorStatus({ code: err.statusCode || 404, message: err.message });
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [id, user]);

  if (loading) {
    return (
      <MainLayout title="Sarai — Loading Stay">
        <Loader label="Loading stay details..." />
      </MainLayout>
    );
  }

  if (errorStatus || !listing) {
    return <ErrorPage statusCode={errorStatus?.code || 404} message={errorStatus?.message || "Listing not found."} />;
  }

  const rawImages = listing.images?.length ? listing.images : [listing.image].filter((img) => img?.url);
  const galleryImages = rawImages.length ? rawImages : [{ url: defaultImageUrl }];

  const handleToggleSave = async () => {
    if (!user) {
      navigate("/user/login", { state: { from: `/listings/${listing._id}` } });
      return;
    }
    const next = !isSaved;
    setIsSaved(next);
    try {
      const data = await api.toggleWishlist(listing._id);
      setIsSaved(Boolean(data.inWishlist));
      setActionStatus(data.inWishlist ? "Saved to wishlist." : "Removed from wishlist.");
    } catch (err) {
      setIsSaved(!next);
      showError(err.message || "Failed to update wishlist.");
    }
  };

  const handleShare = async () => {
    const shareUrl = new URL(window.location.href);
    shareUrl.searchParams.delete("photo");
    const shareData = { title: listing.title, text: `View ${listing.title}`, url: shareUrl.toString() };
    try {
      if (navigator.share) await navigator.share(shareData);
      else {
        await navigator.clipboard.writeText(shareData.url);
        setActionStatus("Listing link copied.");
        showSuccess("Listing link copied.");
      }
    } catch (err) {
      if (err.name !== "AbortError") {
        setActionStatus("Unable to share this listing.");
      }
    }
  };

  const handleDeleteListing = async () => {
    setDeleting(true);
    try {
      const data = await api.deleteListing(listing._id);
      showSuccess(data.message || "Listing deleted successfully.");
      navigate("/listings");
    } catch (err) {
      showError(err.message || "Could not delete listing.");
      setDeleting(false);
    }
  };

  return (
    <MainLayout title={`Sarai — ${listing.title}`}>
      <main className="show-listing-page">
        <Link to="/listings" className="back-link">&larr; Back to listings</Link>

        <div className="show-listing-card">
          <PhotoGallery
            images={galleryImages}
            title={listing.title}
            isSaved={isSaved}
            onToggleSave={handleToggleSave}
            onShare={handleShare}
            actionStatus={actionStatus}
          />

          <div className="show-listing-content">
            <p className="show-listing-eyebrow">Featured stay</p>
            <p className="show-listing-location">
              <i className="fa-solid fa-location-dot" aria-hidden="true" />{" "}
              {[listing.location, listing.country].filter(Boolean).join(", ")}
            </p>
            <h1>{listing.title}</h1>
            {listing.owner && (
              <p className="show-listing-owner">
                <i className="fa-regular fa-circle-user" aria-hidden="true" /> Hosted by{" "}
                <strong>{listing.owner.username}</strong>
              </p>
            )}
            <p className="show-listing-description">{listing.description}</p>

            <div className="show-listing-price">
              <strong>
                {listing.price != null ? `₹ ${Number(listing.price).toLocaleString("en-IN")}` : "Price unavailable"}
              </strong>
              {listing.price != null && <span> / night</span>}
            </div>

            <div className="show-listing-facts" aria-label="Listing details">
              <span><i className="fa-solid fa-house" aria-hidden="true" /> Entire place</span>
              <span><i className="fa-solid fa-star" aria-hidden="true" /> {listing.category || "Stay"}</span>
            </div>

            {isOwner ? (
              <div className="show-listing-actions">
                <Link to={`/listings/${listing._id}/edit`} className="btn btn-dark">
                  <i className="fa-solid fa-pen" aria-hidden="true" /> Edit listing
                </Link>
                <button
                  type="button"
                  className="btn btn-outline-danger"
                  disabled={deleting}
                  onClick={handleDeleteListing}
                >
                  <i className="fa-regular fa-trash-can" aria-hidden="true" />{" "}
                  {deleting ? "Deleting..." : "Delete listing"}
                </button>
              </div>
            ) : user ? (
              <BookingForm listing={listing} />
            ) : (
              <div className="booking-login-prompt" role="region" aria-label="Book this stay">
                <div className="booking-login-prompt-header">
                  <div className="booking-login-prompt-badge">
                    <i className="fa-solid fa-calendar-check" aria-hidden="true" />
                    <span>Reservation</span>
                  </div>
                  {listing.price != null && (
                    <div className="booking-login-prompt-rate">
                      <span className="booking-login-prompt-amount">&#8377; {Number(listing.price).toLocaleString("en-IN")}</span>
                      <span className="booking-login-prompt-period">/ night</span>
                    </div>
                  )}
                </div>

                <div className="booking-login-prompt-body">
                  <div className="booking-login-prompt-cta-group">
                    <Link
                      to="/user/login"
                      state={{ from: `/listings/${listing._id}` }}
                      className="booking-login-prompt-btn"
                    >
                      <i className="fa-solid fa-arrow-right-to-bracket" aria-hidden="true" />
                      <span>Log in to book</span>
                      <i className="fa-solid fa-arrow-right booking-login-prompt-arrow" aria-hidden="true" />
                    </Link>
                    <p className="booking-login-prompt-secondary">
                      Don&apos;t have an account? <Link to="/user/signup">Join Sarai</Link>
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>

        <ReviewsSection
          listingId={listing._id}
          reviews={listing.reviews || []}
          onReviewAdded={(newReview) => setListing((prev) => ({
            ...prev,
            reviews: [...(prev.reviews || []), newReview]
          }))}
          onReviewDeleted={(reviewId) => setListing((prev) => ({
            ...prev,
            reviews: (prev.reviews || []).filter((r) => r._id !== reviewId)
          }))}
        />

        <ListingMap listing={listing} />
      </main>
    </MainLayout>
  );
}
