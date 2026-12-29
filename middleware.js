const Joi = require("joi");
const ExpressError = require("./utils/ExpressError.js");
const Listing = require("./models/Listing.js");
const Review = require("./models/review.js");
const { LISTING_CATEGORIES } = require("./utils/listingOptions.js");

const isLoggedIn = (req, res, next) => {
    if (req.isAuthenticated()) {
        return next();
    }

    req.session.returnTo = req.originalUrl;
    req.flash("error", "You must be logged in to continue.");
    res.redirect("/user/login");
};

const isOwner = async (req, res, next) => {
    const foundListing = await Listing.findById(req.params.id);

    if (!foundListing) {
        throw new ExpressError(404, "Listing not found");
    }

    if (!foundListing.owner || !foundListing.owner.equals(req.user._id)) {
        req.flash("error", "You do not have permission to do that.");
        return res.redirect(`/listings/${foundListing._id}`);
    }

    req.listing = foundListing;
    next();
};

const isReviewAuthor = async (req, res, next) => {
    const foundReview = await Review.findById(req.params.reviewId);

    if (!foundReview) {
        throw new ExpressError(404, "Review not found");
    }

    if (!foundReview.author || !foundReview.author.equals(req.user._id)) {
        req.flash("error", "You can only delete your own reviews.");
        return res.redirect(`/listings/${req.params.id}`);
    }

    req.review = foundReview;
    next();
};

const listingSchema = Joi.object({
    title: Joi.string().trim().required(),
    description: Joi.string().allow(""),
    taxApplicable: Joi.boolean().default(false),
    taxRate: Joi.number().min(0).max(100).default(0),
    category: Joi.string().valid(...LISTING_CATEGORIES).default("Other"),
    image: Joi.object({
        filename: Joi.string().allow(""),
        url: Joi.string().uri({ allowRelative: true }).allow("")
    }),
    price: Joi.number().min(0).required(),
    location: Joi.string().allow(""),
    country: Joi.string().allow("")
}).required();

const reviewSchema = Joi.object({
    rating: Joi.number().integer().min(1).max(5).required(),
    comment: Joi.string().trim().required()
}).required();

const bookingSchema = Joi.object({
    checkIn: Joi.date().required(),
    checkOut: Joi.date().greater(Joi.ref("checkIn")).required(),
    guests: Joi.number().integer().min(1).max(16).required()
}).required();

const validateListing = (req, res, next) => {
    const listingData = req.body?.listing;

    if (!listingData || typeof listingData !== "object" || Array.isArray(listingData)) {
        return next(new ExpressError(400, "Listing data is required."));
    }

    const { error, value } = listingSchema.validate(listingData, {
        abortEarly: false,
        convert: true
    });

    if (error) {
        const message = error.details.map((detail) => detail.message).join(", ");
        return next(new ExpressError(400, message));
    }

    req.body.listing = value;
    next();
};

const validateReview = (req, res, next) => {
    const { error, value } = reviewSchema.validate(req.body?.review, {
        abortEarly: false,
        convert: true
    });

    if (error) {
        const message = error.details.map((detail) => detail.message).join(", ");
        return next(new ExpressError(400, message));
    }

    req.body.review = value;
    next();
};

const validateBooking = (req, res, next) => {
    const { error, value } = bookingSchema.validate(req.body?.booking, {
        abortEarly: false,
        convert: true
    });

    if (error) {
        const message = error.details.map((detail) => detail.message).join(", ");
        return next(new ExpressError(400, message));
    }

    req.body.booking = value;
    next();
};

module.exports = {
    listingSchema,
    reviewSchema,
    bookingSchema,
    validateListing,
    validateReview,
    validateBooking,
    isLoggedIn,
    isOwner,
    isReviewAuthor
};