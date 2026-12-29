import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../services/api.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { getAverageRating } from "../utils/listingFilters.js";

export default function ReviewsSection({ listingId, reviews, onReviewAdded, onReviewDeleted }) {
  const { user } = useAuth();
  const { showSuccess, showError } = useFlash();

  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState("");
  const [validated, setValidated] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const reviewCount = reviews.length;
  const averageRating = getAverageRating(reviews) || 0;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setValidated(true);
    if (!comment.trim()) return;

    setSubmitting(true);
    try {
      const data = await api.createReview(listingId, { rating: Number(rating), comment: comment.trim() });
      onReviewAdded(data.review);
      setRating(5);
      setComment("");
      setValidated(false);
      showSuccess(data.message || "Thanks for sharing your experience.");
    } catch (err) {
      showError(err.message || "Could not submit review.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (reviewId) => {
    try {
      const data = await api.deleteReview(listingId, reviewId);
      onReviewDeleted(reviewId);
      showSuccess(data.message || "Your review was deleted.");
    } catch (err) {
      showError(err.message || "Could not delete review.");
    }
  };

  return (
    <section className="review-section" aria-labelledby="review-heading">
      <div className="review-header">
        <div>
          <p className="show-listing-eyebrow">Guest feedback</p>
          <h2 id="review-heading">What guests are saying</h2>
          <p>Real stays, thoughtful notes, and little details from people who have been here.</p>
        </div>
        {reviewCount > 0 && (
          <div className="review-score" aria-label={`Average rating ${averageRating.toFixed(1)} out of 5`}>
            <strong>{averageRating.toFixed(1)}</strong>
            <div>
              <div className="review-score-stars" aria-hidden="true">
                {[1, 2, 3, 4, 5].map((star) => (
                  <i key={star} className={`fa-${star <= Math.round(averageRating) ? "solid" : "regular"} fa-star`} />
                ))}
              </div>
              <span>{reviewCount} review{reviewCount === 1 ? "" : "s"}</span>
            </div>
          </div>
        )}
      </div>

      <div className="review-highlights" aria-label="Review highlights">
        <span><i className="fa-solid fa-bed" aria-hidden="true" /> Comfortable stay</span>
        <span><i className="fa-solid fa-location-dot" aria-hidden="true" /> Great location</span>
        <span><i className="fa-solid fa-sparkles" aria-hidden="true" /> Thoughtfully kept</span>
        <span><i className="fa-solid fa-heart" aria-hidden="true" /> Loved by guests</span>
      </div>

      {user ? (
        <form
          className={`review-form needs-validation ${validated ? "was-validated" : ""}`}
          onSubmit={handleSubmit}
          noValidate
        >
          <div className="review-form-heading">
            <div>
              <span className="review-form-kicker">Your turn</span>
              <h3>Share your stay</h3>
            </div>
            <i className="fa-regular fa-pen-to-square" aria-hidden="true" />
          </div>
          <div className="review-form-grid">
            <div className="review-field">
              <label htmlFor="rating" className="form-label">Rating</label>
              <div className="rating-control">
                <input
                  id="rating"
                  type="range"
                  min="1"
                  max="5"
                  value={rating}
                  onChange={(e) => setRating(Number(e.target.value))}
                  className="form-range"
                  required
                />
                <output htmlFor="rating" id="rating-value">{rating} / 5</output>
              </div>
            </div>

            <div className="review-field">
              <label htmlFor="comment" className="form-label">Comments</label>
              <textarea
                id="comment"
                rows="5"
                className="form-control"
                placeholder="What did you enjoy about this place?"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                required
              />
              <div className="invalid-feedback">Please add a comment before submitting.</div>
            </div>
          </div>
          <button type="submit" className="review-submit" disabled={submitting}>
            <i className="fa-regular fa-paper-plane" aria-hidden="true" />{" "}
            {submitting ? "Submitting..." : "Submit review"}
          </button>
        </form>
      ) : (
        <div className="review-login-prompt" role="status">
          <p>Please log in to share your experience.</p>
          <Link to="/user/login">Log in to review</Link>
        </div>
      )}

      <div className="reviews-list" aria-label="Guest reviews">
        <div className="reviews-list-heading">
          <div>
            <span className="reviews-list-kicker">From the community</span>
            <h3>Guest reviews</h3>
          </div>
          <span>{reviewCount} review{reviewCount === 1 ? "" : "s"}</span>
        </div>

        {reviewCount > 0 ? (
          <div className="review-cards">
            {reviews.map((review) => {
              const authorName = review.author?.username || "Guest";
              const canDelete = Boolean(user && review.author?._id && review.author._id === user._id);
              return (
                <article key={review._id} className="review-card">
                  <div className="review-card-topline">
                    <div className="review-author-info">
                      <span className="review-avatar" aria-hidden="true">{authorName.charAt(0).toUpperCase()}</span>
                      <div>
                        <strong>{authorName}</strong>
                        <span>Stayed at this Sarai</span>
                      </div>
                    </div>
                    {review.createdAt && (
                      <time dateTime={new Date(review.createdAt).toISOString()}>
                        {new Date(review.createdAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                      </time>
                    )}
                  </div>
                  <div className="review-stars" aria-label={`${review.rating} out of 5 stars`}>
                    {[1, 2, 3, 4, 5].map((star) => (
                      <i key={star} className={`fa-${star <= review.rating ? "solid" : "regular"} fa-star`} aria-hidden="true" />
                    ))}
                    <span>{review.rating}.0</span>
                  </div>
                  <div className="review-card-footer">
                    <p>{review.comment}</p>
                    {canDelete && (
                      <button
                        type="button"
                        className="review-delete"
                        aria-label="Delete this review"
                        title="Delete review"
                        onClick={() => handleDelete(review._id)}
                      >
                        <i className="fa-regular fa-trash-can" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="reviews-empty">No reviews yet. Be the first to share your experience.</p>
        )}
      </div>
    </section>
  );
}
