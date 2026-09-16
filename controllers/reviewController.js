const ExpressError = require("../utils/ExpressError.js");
const Listing = require("../models/Listing.js");
const Review = require("../models/review.js");

const create = async (req, res) => {
    const foundListing = await Listing.findById(req.params.id);

    if (!foundListing) {
        throw new ExpressError(404, "Listing not found");
    }

    const newReview = new Review({
        ...req.body.review,
        author: req.user._id
    });

    await newReview.save();
    await Listing.findByIdAndUpdate(foundListing._id, {
        $push: { reviews: newReview._id }
    });

    req.flash("success", "Thanks for sharing your experience.");
    res.redirect(`/listings/${foundListing._id}`);
};

const remove = async (req, res) => {
    const foundListing = await Listing.findById(req.params.id);

    if (!foundListing) {
        throw new ExpressError(404, "Listing not found");
    }

    const reviewBelongsToListing = foundListing.reviews.some(
        (reviewId) => reviewId.toString() === req.params.reviewId
    );

    if (!reviewBelongsToListing) {
        throw new ExpressError(404, "Review not found");
    }

    foundListing.reviews.pull(req.params.reviewId);
    await foundListing.save();
    await Review.findByIdAndDelete(req.review._id);

    req.flash("success", "Your review was deleted.");
    res.redirect(`/listings/${foundListing._id}`);
};

module.exports = {
    create,
    remove
};
