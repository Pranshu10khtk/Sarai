const ExpressError = require("../utils/ExpressError.js");
const mongoose = require("mongoose");
const Listing = require("../models/Listing.js");
const User = require("../models/user.js");
const Review = require("../models/review.js");

const toggle = async (req, res) => {
    const listingId = req.body.listingId || req.query.listingId;
    const user = req.user;

    if (!mongoose.isValidObjectId(listingId)) {
        return res.status(400).json({ success: false, message: "A valid listing ID is required" });
    }

    const listing = await Listing.findById(listingId);
    if (!listing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (!user.wishlist) {
        user.wishlist = [];
    }

    const isInWishlist = user.wishlist.some(id => (id._id || id).toString() === listingId.toString());

    if (isInWishlist) {
        user.wishlist = user.wishlist.filter(id => (id._id || id).toString() !== listingId.toString());
        await user.save();
        req.flash("success", "Removed from wishlist");
    } else {
        user.wishlist.push(listingId);
        await user.save();
        req.flash("success", "Added to wishlist");
    }

    // If AJAX request, return JSON
    if (req.xhr || req.headers.accept?.includes('application/json')) {
        return res.json({ success: true, inWishlist: !isInWishlist });
    }

    const referrer = req.get("Referrer") || "";
    let safeRedirect = `/listings/${listingId}`;
    if (referrer) {
        try {
            const parsed = new URL(referrer, `${req.protocol}://${req.get("host")}`);
            if (parsed.host === req.get("host")) {
                safeRedirect = parsed.pathname + parsed.search;
            }
        } catch {
            safeRedirect = `/listings/${listingId}`;
        }
    }

    res.redirect(safeRedirect);
};

const index = async (req, res) => {
    const user = await User.findById(req.user._id).populate({
        path: "wishlist",
        populate: {
            path: "reviews"
        }
    });
    const wishlist = (user && user.wishlist ? user.wishlist : []).filter(Boolean);
    res.render("users/wishlist", { wishlist });
};

module.exports = {
    toggle,
    index
};