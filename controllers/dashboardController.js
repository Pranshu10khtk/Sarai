const ExpressError = require("../utils/ExpressError.js");
const User = require("../models/user.js");
const Booking = require("../models/booking.js");
const Listing = require("../models/Listing.js");

const dashboard = async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist");
    const wishlist = user.wishlist.filter(Boolean);
    
    // Get upcoming bookings (checkIn >= today)
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    const upcomingBookings = await Booking.find({
        guest: req.user._id,
        checkIn: { $gte: today }
    })
    .populate("listing")
    .sort({ checkIn: 1 })
    .limit(3);
    
    // Get past bookings
    const pastBookings = await Booking.find({
        guest: req.user._id,
        checkIn: { $lt: today }
    })
    .populate("listing")
    .sort({ checkIn: -1 })
    .limit(3);
    
    // Get user's listings if they are a host
    const userListings = await Listing.find({ owner: req.user._id })
        .sort({ _id: -1 })
        .limit(3);
    
    res.render("users/dashboard", {
        user,
        wishlist,
        wishlistCount: wishlist.length,
        upcomingBookings,
        pastBookings,
        userListings,
        isHost: userListings.length > 0
    });
};

module.exports = {
    dashboard
};