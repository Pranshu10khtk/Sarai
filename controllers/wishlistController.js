const ExpressError = require("../utils/ExpressError.js");
const mongoose = require("mongoose");
const Listing = require("../models/Listing.js");
const User = require("../models/user.js");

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

    const isInWishlist = user.wishlist.some(id => id.equals(listingId));

    if (isInWishlist) {
        user.wishlist = user.wishlist.filter(id => !id.equals(listingId));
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

    res.redirect(req.get("Referrer") || `/listings/${listingId}`);
};

const index = async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.render("users/wishlist", { wishlist: user.wishlist.filter(Boolean) });
};

module.exports = {
    toggle,
    index
};