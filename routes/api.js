const express = require("express");
const path = require("path");
const mongoose = require("mongoose");
const multer = require("multer");
const passport = require("passport");

const router = express.Router();

const wrapAsync = require("../utils/wrapAsync.js");
const ExpressError = require("../utils/ExpressError.js");
const { storage } = require("../cloudConfig.js");
const { LISTING_CATEGORIES } = require("../utils/listingOptions.js");
const {
    calculateNights,
    calculateTotalPrice,
    validateBookingDates,
    normalizeTaxApplicable
} = require("../utils/bookingUtils.js");
const {
    listingSchema,
    reviewSchema,
    bookingSchema
} = require("../middleware.js");

const Listing = require("../models/Listing.js");
const User = require("../models/user.js");
const Booking = require("../models/booking.js");
const Review = require("../models/review.js");

const DEFAULT_IMAGE_URL = "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const upload = multer({
    storage,
    limits: { fileSize: 10 * 1024 * 1024, files: 10 },
    fileFilter: (req, file, callback) => {
        const allowedImageTypes = ["image/jpeg", "image/png"];
        const allowedExtensions = [".jpg", ".jpeg", ".png"];
        const extension = path.extname(file.originalname).toLowerCase();

        if (allowedImageTypes.includes(file.mimetype) && allowedExtensions.includes(extension)) {
            return callback(null, true);
        }

        callback(new ExpressError(400, "Only JPG, JPEG, and PNG images are allowed."));
    }
});

const uploadListingImagesApi = (req, res, next) => {
    const contentType = req.headers["content-type"] || "";
    if (!contentType.includes("multipart/form-data")) {
        return next();
    }

    upload.fields([
        { name: "listingImages", maxCount: 10 },
        { name: "listingImage", maxCount: 1 }
    ])(req, res, (error) => {
        if (!error) return next();

        const message = error.code === "LIMIT_FILE_SIZE"
            ? "Each photo must be 10 MB or smaller."
            : ["LIMIT_FILE_COUNT", "LIMIT_UNEXPECTED_FILE"].includes(error.code)
                ? "You can upload up to 10 photos per listing."
                : error.message || "The image could not be uploaded.";

        return next(new ExpressError(400, message));
    });
};

const sanitizeUser = (user) => {
    if (!user) return null;
    return {
        _id: user._id.toString(),
        username: user.username,
        email: user.email,
        wishlistCount: Array.isArray(user.wishlist) ? user.wishlist.length : 0
    };
};

const getImageData = (file) => {
    if (!file) return null;
    if (file.path && file.path.startsWith("http")) {
        return {
            filename: file.filename || file.originalname || "listingimage",
            url: file.path
        };
    }
    if (file.filename) {
        return {
            filename: file.filename,
            url: `/uploads/${file.filename}`
        };
    }
    return null;
};

const getUploadedImages = (files = {}) => [
    ...(files.listingImages || []),
    ...(files.listingImage || [])
].map(getImageData).filter(Boolean);

const getExistingImages = (listing) => {
    if (listing.images?.length) return listing.images;
    if (listing.image?.url && listing.image.url !== DEFAULT_IMAGE_URL) return [listing.image];
    return [];
};

const apiRequireAuth = (req, res, next) => {
    if (req.isAuthenticated && req.isAuthenticated() && req.user) {
        return next();
    }
    return next(new ExpressError(401, "You must be logged in to continue."));
};

const validateObjectId = (id, label = "Resource") => {
    if (!mongoose.isValidObjectId(id)) {
        throw new ExpressError(404, `${label} not found.`);
    }
};

const extractListingPayload = (body = {}) => {
    const source = body.listing && typeof body.listing === "object" && !Array.isArray(body.listing)
        ? body.listing
        : body;

    const payload = {
        title: source.title,
        description: source.description ?? "",
        taxApplicable: normalizeTaxApplicable(source.taxApplicable) || source.taxApplicable === "on",
        taxRate: source.taxRate === "" || source.taxRate == null ? 0 : source.taxRate,
        category: source.category || "Other",
        price: source.price,
        location: source.location ?? "",
        country: source.country ?? ""
    };

    if (source.image && typeof source.image === "object") {
        payload.image = {
            filename: source.image.filename || "",
            url: source.image.url || ""
        };
    } else if (typeof source.imageUrl === "string") {
        payload.image = { filename: "listingimage", url: source.imageUrl.trim() };
    }

    return payload;
};

const validateWithSchema = (schema, data) => {
    const { error, value } = schema.validate(data, {
        abortEarly: false,
        convert: true,
        stripUnknown: true
    });

    if (error) {
        throw new ExpressError(400, error.details.map((d) => d.message).join(", "));
    }

    return value;
};

const getUserWishlistIds = async (user) => {
    if (!user?._id) return [];
    const doc = await User.findById(user._id).select("wishlist").lean();
    return doc?.wishlist?.map((id) => id.toString()) || [];
};

const sanitizeReturnTo = (value) => {
    if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) {
        return "/listings";
    }
    return value;
};

// ============================================================================
// Public Runtime Config (NEVER expose private credentials!)
// ============================================================================
router.get("/config", (req, res) => {
    res.json({
        mapToken: process.env.MAP_TOKEN || "",
        listingCategories: LISTING_CATEGORIES,
        defaultImageUrl: DEFAULT_IMAGE_URL
    });
});

// ============================================================================
// Authentication Endpoints
// ============================================================================
router.get("/auth/me", (req, res) => {
    res.json({ user: req.user ? sanitizeUser(req.user) : null });
});

router.post("/auth/signup", wrapAsync(async (req, res) => {
    const { username, email, password } = req.body || {};

    const cleanUsername = typeof username === "string" ? username.trim() : "";
    const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
    const cleanPassword = typeof password === "string" ? password : "";

    if (!cleanUsername || cleanUsername.length < 3) {
        throw new ExpressError(400, "Username must be at least 3 characters long.");
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
        throw new ExpressError(400, "Please provide a valid email address.");
    }
    if (!cleanPassword || cleanPassword.length < 8) {
        throw new ExpressError(400, "Password must be at least 8 characters long.");
    }

    const existingEmail = await User.findOne({ email: cleanEmail });
    if (existingEmail) {
        throw new ExpressError(409, "An account with that email address already exists.");
    }

    const existingUsername = await User.findOne({ username: cleanUsername });
    if (existingUsername) {
        throw new ExpressError(409, "A user with the given username is already registered.");
    }

    const newUser = new User({ username: cleanUsername, email: cleanEmail });
    const registeredUser = await User.register(newUser, cleanPassword);

    await new Promise((resolve, reject) => {
        req.login(registeredUser, (err) => {
            if (err) reject(err);
            else resolve();
        });
    });

    res.status(201).json({
        user: sanitizeUser(registeredUser),
        message: "Welcome to Sarai. Your stay starts here."
    });
}));

router.post("/auth/login", (req, res, next) => {
    // Support both `username` and `identifier` fields from React login form
    if (req.body && !req.body.username && typeof req.body.identifier === "string") {
        req.body.username = req.body.identifier;
    }

    passport.authenticate("local", (err, user, info) => {
        if (err) return next(err);
        if (!user) {
            return next(new ExpressError(401, info?.message || "Invalid username, email, or password."));
        }

        req.login(user, (loginErr) => {
            if (loginErr) return next(loginErr);

            const redirectTo = sanitizeReturnTo(req.session?.returnTo);
            if (req.session) delete req.session.returnTo;

            return res.json({
                user: sanitizeUser(user),
                redirectTo,
                message: "Welcome back to Sarai."
            });
        });
    })(req, res, next);
});

router.post("/auth/logout", (req, res, next) => {
    req.logout((err) => {
        if (err) return next(err);
        res.json({ message: "You have been logged out successfully." });
    });
});

// ============================================================================
// Listings CRUD & Search
// ============================================================================
router.get("/listings", wrapAsync(async (req, res) => {
    const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const category = typeof req.query.category === "string" ? req.query.category.trim() : "";
    const minPrice = req.query.minPrice === "" || req.query.minPrice == null ? null : Number(req.query.minPrice);
    const maxPrice = req.query.maxPrice === "" || req.query.maxPrice == null ? null : Number(req.query.maxPrice);
    const includeTax = req.query.includeTax === "1" || req.query.includeTax === "true";

    const allListings = await Listing.find({}).populate("reviews").lean();
    const userWishlist = await getUserWishlistIds(req.user);

    const normalizedQuery = searchQuery.toLocaleLowerCase();
    const filtered = allListings.filter((listing) => {
        if (category && (listing.category || "Other") !== category) return false;

        const basePrice = listing.price != null && Number.isFinite(Number(listing.price)) ? Number(listing.price) : null;
        const effectivePrice = basePrice != null && includeTax && normalizeTaxApplicable(listing.taxApplicable)
            ? basePrice * (1 + (Number(listing.taxRate) || 0) / 100)
            : basePrice;

        if (minPrice != null && Number.isFinite(minPrice) && (effectivePrice == null || effectivePrice < minPrice)) return false;
        if (maxPrice != null && Number.isFinite(maxPrice) && (effectivePrice == null || effectivePrice > maxPrice)) return false;

        if (!normalizedQuery) return true;

        const searchableText = [listing.title, listing.description, listing.location, listing.country]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase();
        return searchableText.includes(normalizedQuery);
    });

    res.json({
        listings: filtered,
        total: filtered.length,
        categories: LISTING_CATEGORIES,
        wishlist: userWishlist,
        searchQuery
    });
}));

router.get("/listings/:id", wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");

    const foundListing = await Listing.findById(req.params.id)
        .populate("owner", "username email")
        .populate({
            path: "reviews",
            populate: { path: "author", select: "username" }
        })
        .lean();

    if (!foundListing) {
        throw new ExpressError(404, "Listing not found.");
    }

    const isOwner = Boolean(req.user && foundListing.owner && foundListing.owner._id.toString() === req.user._id.toString());
    const userWishlist = await getUserWishlistIds(req.user);
    const inWishlist = userWishlist.includes(foundListing._id.toString());

    res.json({
        listing: foundListing,
        isOwner,
        inWishlist
    });
}));

router.post("/listings", apiRequireAuth, uploadListingImagesApi, wrapAsync(async (req, res) => {
    const rawPayload = extractListingPayload(req.body);
    const validated = validateWithSchema(listingSchema, rawPayload);
    validated.taxApplicable = normalizeTaxApplicable(validated.taxApplicable);

    const uploadedImages = getUploadedImages(req.files);
    if (uploadedImages.length) {
        validated.images = uploadedImages;
        validated.image = uploadedImages[0];
    }

    if (!validated.image?.url?.trim()) {
        delete validated.image;
    }

    const newListing = new Listing({
        ...validated,
        owner: req.user._id
    });

    await newListing.save();

    res.status(201).json({
        listing: newListing,
        message: "Your listing has been published."
    });
}));

router.put("/listings/:id", apiRequireAuth, uploadListingImagesApi, wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");

    const existing = await Listing.findById(req.params.id);
    if (!existing) {
        throw new ExpressError(404, "Listing not found.");
    }
    if (!existing.owner || !existing.owner.equals(req.user._id)) {
        throw new ExpressError(403, "You do not have permission to edit this listing.");
    }

    const rawPayload = extractListingPayload(req.body);
    const validated = validateWithSchema(listingSchema, rawPayload);
    validated.taxApplicable = normalizeTaxApplicable(validated.taxApplicable);

    const uploadedImages = getUploadedImages(req.files);
    if (uploadedImages.length) {
        validated.images = [...getExistingImages(existing), ...uploadedImages];
        validated.image = validated.images[0];
    }

    if (validated.image && !validated.image.url?.trim()) {
        delete validated.image;
    }

    const updated = await Listing.findByIdAndUpdate(existing._id, validated, {
        returnDocument: "after",
        runValidators: true
    });

    res.json({
        listing: updated,
        message: "Listing updated successfully."
    });
}));

router.delete("/listings/:id", apiRequireAuth, wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");

    const existing = await Listing.findById(req.params.id);
    if (!existing) {
        throw new ExpressError(404, "Listing not found.");
    }
    if (!existing.owner || !existing.owner.equals(req.user._id)) {
        throw new ExpressError(403, "You do not have permission to delete this listing.");
    }

    await Listing.findByIdAndDelete(existing._id);

    res.json({ message: "Listing deleted successfully." });
}));

// ============================================================================
// Reviews
// ============================================================================
router.post("/listings/:id/reviews", apiRequireAuth, wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");

    const foundListing = await Listing.findById(req.params.id);
    if (!foundListing) {
        throw new ExpressError(404, "Listing not found.");
    }

    const reviewInput = req.body?.review && typeof req.body.review === "object" ? req.body.review : req.body;
    const validated = validateWithSchema(reviewSchema, reviewInput);

    const newReview = new Review({
        ...validated,
        author: req.user._id
    });

    await newReview.save();
    await Listing.findByIdAndUpdate(foundListing._id, {
        $push: { reviews: newReview._id }
    });

    const populated = await Review.findById(newReview._id).populate("author", "username").lean();

    res.status(201).json({
        review: populated,
        message: "Thanks for sharing your experience."
    });
}));

router.delete("/listings/:id/reviews/:reviewId", apiRequireAuth, wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");
    validateObjectId(req.params.reviewId, "Review");

    const foundListing = await Listing.findById(req.params.id);
    if (!foundListing) {
        throw new ExpressError(404, "Listing not found.");
    }

    const foundReview = await Review.findById(req.params.reviewId);
    if (!foundReview) {
        throw new ExpressError(404, "Review not found.");
    }

    if (!foundReview.author || !foundReview.author.equals(req.user._id)) {
        throw new ExpressError(403, "You can only delete your own reviews.");
    }

    const belongs = foundListing.reviews.some((id) => id.toString() === req.params.reviewId);
    if (!belongs) {
        throw new ExpressError(404, "Review not found.");
    }

    foundListing.reviews.pull(req.params.reviewId);
    await foundListing.save();
    await Review.findByIdAndDelete(foundReview._id);

    res.json({ message: "Your review was deleted." });
}));

// ============================================================================
// Bookings
// ============================================================================
router.get("/bookings", apiRequireAuth, wrapAsync(async (req, res) => {
    const bookings = await Booking.find({ guest: req.user._id })
        .populate("listing")
        .sort({ createdAt: -1 })
        .lean();

    res.json({ bookings });
}));

router.post("/listings/:id/bookings", apiRequireAuth, wrapAsync(async (req, res) => {
    validateObjectId(req.params.id, "Listing");

    const foundListing = await Listing.findById(req.params.id);
    if (!foundListing) {
        throw new ExpressError(404, "Listing not found.");
    }

    if (foundListing.owner.equals(req.user._id)) {
        throw new ExpressError(400, "You cannot book your own listing.");
    }

    const bookingInput = req.body?.booking && typeof req.body.booking === "object" ? req.body.booking : req.body;
    const { checkIn, checkOut, guests } = validateWithSchema(bookingSchema, bookingInput);

    const dateError = validateBookingDates(checkIn, checkOut);
    if (dateError) {
        throw new ExpressError(400, dateError);
    }

    const conflictingBooking = await Booking.findOne({
        listing: foundListing._id,
        checkIn: { $lt: new Date(checkOut) },
        checkOut: { $gt: new Date(checkIn) }
    });

    if (conflictingBooking) {
        throw new ExpressError(409, "Those dates are already booked. Please choose different dates.");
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
    const populated = await Booking.findById(newBooking._id).populate("listing").lean();

    res.status(201).json({
        booking: populated,
        nights,
        message: `Booking confirmed for ${nights} night${nights === 1 ? "" : "s"}.`
    });
}));

const cancelBookingHandler = wrapAsync(async (req, res) => {
    validateObjectId(req.params.bookingId, "Booking");

    const booking = await Booking.findById(req.params.bookingId);
    if (!booking) {
        throw new ExpressError(404, "Booking not found.");
    }

    if (!booking.guest.equals(req.user._id)) {
        throw new ExpressError(403, "You can only cancel your own bookings.");
    }

    await Booking.findByIdAndDelete(req.params.bookingId);

    res.json({ message: "Your booking has been cancelled." });
});

router.delete("/bookings/:bookingId", apiRequireAuth, cancelBookingHandler);
router.delete("/listings/:id/bookings/:bookingId", apiRequireAuth, cancelBookingHandler);

// ============================================================================
// Wishlist
// ============================================================================
router.get("/wishlist", apiRequireAuth, wrapAsync(async (req, res) => {
    const user = await User.findById(req.user._id)
        .populate({
            path: "wishlist",
            populate: { path: "reviews" }
        })
        .lean();

    const wishlist = (user?.wishlist || []).filter(Boolean);
    res.json({ wishlist });
}));

router.post("/wishlist/toggle", apiRequireAuth, wrapAsync(async (req, res) => {
    const listingId = req.body?.listingId;
    if (!mongoose.isValidObjectId(listingId)) {
        throw new ExpressError(400, "A valid listing ID is required.");
    }

    const foundListing = await Listing.findById(listingId);
    if (!foundListing) {
        throw new ExpressError(404, "Listing not found.");
    }

    const user = req.user;
    if (!user.wishlist) user.wishlist = [];

    const isInWishlist = user.wishlist.some((id) => (id._id || id).toString() === listingId.toString());
    if (isInWishlist) {
        user.wishlist = user.wishlist.filter((id) => (id._id || id).toString() !== listingId.toString());
    } else {
        user.wishlist.push(listingId);
    }

    await user.save();

    res.json({
        success: true,
        inWishlist: !isInWishlist,
        message: isInWishlist ? "Removed from wishlist" : "Added to wishlist"
    });
}));

// ============================================================================
// User Dashboard
// ============================================================================
router.get("/users/dashboard", apiRequireAuth, wrapAsync(async (req, res) => {
    const user = await User.findById(req.user._id).populate("wishlist").lean();
    const wishlist = (user?.wishlist || []).filter(Boolean);

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const [upcomingBookings, pastBookings, userListings] = await Promise.all([
        Booking.find({ guest: req.user._id, checkIn: { $gte: today } })
            .populate("listing")
            .sort({ checkIn: 1 })
            .limit(3)
            .lean(),
        Booking.find({ guest: req.user._id, checkIn: { $lt: today } })
            .populate("listing")
            .sort({ checkIn: -1 })
            .limit(3)
            .lean(),
        Listing.find({ owner: req.user._id })
            .sort({ _id: -1 })
            .limit(3)
            .lean()
    ]);

    res.json({
        user: sanitizeUser(user),
        wishlist,
        wishlistCount: wishlist.length,
        upcomingBookings,
        pastBookings,
        userListings,
        isHost: userListings.length > 0
    });
}));

// ============================================================================
// API-only 404 & JSON Error Handler (never falls through to EJS/HTML)
// ============================================================================
router.use((req, res, next) => next(new ExpressError(404, "API endpoint not found.")));

router.use((err, req, res, next) => {
    const statusCode = err.statusCode
        || (err.name === "CastError" ? 404 : 0)
        || (err.name === "MulterError" ? 400 : 500);

    if (statusCode >= 500) {
        console.error("[API ERROR]", err);
    }

    res.status(statusCode).json({
        error: true,
        statusCode,
        message: statusCode >= 500 ? "Something went wrong on the server." : (err.message || "Request failed.")
    });
});

module.exports = router;
