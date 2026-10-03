const ExpressError = require("../utils/ExpressError.js");
const Listing = require("../models/Listing.js");
const Booking = require("../models/booking.js");
const { calculateNights, calculateTotalPrice, hasDateOverlap, validateBookingDates } = require("../utils/bookingUtils.js");

const create = async (req, res) => {
    const foundListing = await Listing.findById(req.params.id);

    if (!foundListing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (foundListing.owner.equals(req.user._id)) {
        req.flash("error", "You cannot book your own listing.");
        return res.redirect(`/listings/${foundListing._id}`);
    }

    const { checkIn, checkOut, guests } = req.body.booking;

    const dateError = validateBookingDates(checkIn, checkOut);
    if (dateError) {
        req.flash("error", dateError);
        return res.redirect(`/listings/${foundListing._id}`);
    }

    const conflictingBooking = await Booking.findOne({
        listing: foundListing._id,
        checkIn: { $lt: new Date(checkOut) },
        checkOut: { $gt: new Date(checkIn) }
    });

    if (conflictingBooking) {
        req.flash("error", "Those dates are already booked. Please choose different dates.");
        return res.redirect(`/listings/${foundListing._id}`);
    }

    const nights = calculateNights(checkIn, checkOut);
    const totalPrice = calculateTotalPrice(foundListing, checkIn, checkOut);

    const newBooking = new Booking({
        listing: foundListing._id,
        guest: req.user._id,
        checkIn: new Date(checkIn),
        checkOut: new Date(checkOut),
        guests,
        totalPrice
    });

    await newBooking.save();

    req.flash("success", `Booking confirmed for ${nights} night${nights === 1 ? "" : "s"}.`);
    res.redirect("/user/bookings");
};

const index = async (req, res) => {
    const bookings = await Booking.find({ guest: req.user._id })
        .populate("listing")
        .sort({ createdAt: -1 });

    res.render("users/bookings", { bookings });
};

const remove = async (req, res) => {
    const booking = await Booking.findById(req.params.bookingId);

    if (!booking) {
        throw new ExpressError(404, "Booking not found");
    }

    if (!booking.guest.equals(req.user._id)) {
        req.flash("error", "You can only cancel your own bookings.");
        return res.redirect("/user/bookings");
    }

    await Booking.findByIdAndDelete(req.params.bookingId);

    req.flash("success", "Your booking has been cancelled.");
    res.redirect("/user/bookings");
};

module.exports = {
    create,
    index,
    remove
};
