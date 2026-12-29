import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../services/api.js";
import { useFlash } from "../context/FlashContext.jsx";
import { calculateBookingTotal, calculateNights } from "../utils/bookingUtils.js";

const MIN_GUESTS = 1;
const MAX_GUESTS = 16;

export default function BookingForm({ listing }) {
  const navigate = useNavigate();
  const { showSuccess, showError } = useFlash();

  const todayStr = new Date().toISOString().split("T")[0];
  const [checkIn, setCheckIn] = useState("");
  const [checkOut, setCheckOut] = useState("");
  const [guests, setGuests] = useState(1);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);

  const nights = calculateNights(checkIn, checkOut);
  const total = nights > 0 ? calculateBookingTotal(listing, checkIn, checkOut) : 0;

  const minCheckOut = checkIn
    ? (() => {
        const d = new Date(checkIn);
        d.setDate(d.getDate() + 1);
        return d.toISOString().split("T")[0];
      })()
    : todayStr;

  const validate = () => {
    const nextErrors = {};
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!checkIn) nextErrors.checkIn = "Please select a check-in date.";
    else if (new Date(checkIn) < today) nextErrors.checkIn = "Check-in date cannot be in the past.";

    if (!checkOut) nextErrors.checkOut = "Please select a check-out date.";
    else if (checkIn && new Date(checkOut) <= new Date(checkIn)) nextErrors.checkOut = "Check-out must be after check-in.";

    if (guests < MIN_GUESTS || guests > MAX_GUESTS) {
      nextErrors.guests = `Guests must be between ${MIN_GUESTS} and ${MAX_GUESTS}.`;
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    if (!validate()) return;

    setSubmitting(true);
    try {
      const data = await api.createBooking(listing._id, { checkIn, checkOut, guests });
      showSuccess(data.message || "Booking confirmed.");
      navigate("/user/bookings");
    } catch (err) {
      showError(err.message || "Could not create booking.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <form className="booking-card" onSubmit={handleSubmit} noValidate>
      <div className="booking-card-header">
        <h2 className="booking-card-title">Book this stay</h2>
        <p className="booking-card-subtitle">Select your dates and number of guests</p>
      </div>

      <div className="booking-card-body">
        <div className="booking-field-group">
          <div className="booking-field">
            <label htmlFor="checkIn" className="booking-field-label">Check-in</label>
            <div className="booking-input-wrap">
              <i className="fa-regular fa-calendar booking-input-icon" aria-hidden="true" />
              <input
                type="date"
                id="checkIn"
                className="booking-input"
                min={todayStr}
                value={checkIn}
                onChange={(e) => {
                  const val = e.target.value;
                  setCheckIn(val);
                  setErrors((prev) => ({ ...prev, checkIn: "" }));
                  if (checkOut && val && new Date(checkOut) <= new Date(val)) {
                    setCheckOut("");
                  }
                }}
                aria-invalid={Boolean(errors.checkIn)}
                aria-describedby="checkIn-error"
                required
              />
            </div>
            <p className="booking-error" id="checkIn-error" role="alert">{errors.checkIn || ""}</p>
          </div>

          <div className="booking-field">
            <label htmlFor="checkOut" className="booking-field-label">Check-out</label>
            <div className="booking-input-wrap">
              <i className="fa-regular fa-calendar booking-input-icon" aria-hidden="true" />
              <input
                type="date"
                id="checkOut"
                className="booking-input"
                min={minCheckOut}
                value={checkOut}
                onChange={(e) => {
                  setCheckOut(e.target.value);
                  setErrors((prev) => ({ ...prev, checkOut: "" }));
                }}
                aria-invalid={Boolean(errors.checkOut)}
                aria-describedby="checkOut-error"
                required
              />
            </div>
            <p className="booking-error" id="checkOut-error" role="alert">{errors.checkOut || ""}</p>
          </div>
        </div>

        <div className="booking-field">
          <span className="booking-field-label" id="guests-label">Guests</span>
          <div className="booking-guest-selector" aria-labelledby="guests-label">
            <button
              type="button"
              className="booking-guest-btn"
              aria-label="Decrease number of guests"
              disabled={guests <= MIN_GUESTS}
              onClick={() => setGuests((prev) => Math.max(MIN_GUESTS, prev - 1))}
            >
              <i className="fa-solid fa-minus" aria-hidden="true" />
            </button>
            <span className="booking-guest-count" aria-live="polite">
              <span>{guests}</span>{" "}
              <span>{guests === 1 ? "Guest" : "Guests"}</span>
            </span>
            <button
              type="button"
              className="booking-guest-btn"
              aria-label="Increase number of guests"
              disabled={guests >= MAX_GUESTS}
              onClick={() => setGuests((prev) => Math.min(MAX_GUESTS, prev + 1))}
            >
              <i className="fa-solid fa-plus" aria-hidden="true" />
            </button>
          </div>
          <p className="booking-error" id="guests-error" role="alert">{errors.guests || ""}</p>
        </div>

        {nights > 0 && (
          <div className="booking-summary">
            <div className="booking-summary-row">
              <span className="booking-summary-nights">{nights} night{nights === 1 ? "" : "s"}</span>
              <span className="booking-summary-price">&#8377; {total.toLocaleString("en-IN")}</span>
            </div>
          </div>
        )}
      </div>

      <div className="booking-card-footer">
        <button type="submit" className="booking-submit-btn" disabled={submitting} aria-busy={submitting}>
          {submitting ? (
            <span className="booking-submit-spinner">
              <i className="fa-solid fa-circle-notch fa-spin" aria-hidden="true" /> Checking availability...
            </span>
          ) : (
            <span className="booking-submit-text">Book now</span>
          )}
        </button>
      </div>
    </form>
  );
}
