const ExpressError = require("../utils/ExpressError.js");
const Listing = require("../models/Listing.js");
const User = require("../models/user.js");
const { LISTING_CATEGORIES } = require("../utils/listingOptions.js");
const { normalizeTaxApplicable } = require("../utils/bookingUtils.js");
const defaultImageUrl = "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b";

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
    if (listing.image?.url && listing.image.url !== defaultImageUrl) return [listing.image];
    return [];
};

const index = async (req, res) => {
    const searchQuery = typeof req.query.q === "string" ? req.query.q.trim() : "";
    const allListing = await Listing.find({})
        .populate("reviews")
        .lean();
    
    // Get user's wishlist for favorite button states
    let userWishlist = [];
    if (req.user) {
        const user = await User.findById(req.user._id).select('wishlist');
        userWishlist = user.wishlist?.map(id => id.toString()) || [];
    }
    
    res.render("listings/index.ejs", { allListing, listingCategories: LISTING_CATEGORIES, userWishlist, searchQuery });
};

const landing = (req, res) => {
    res.render("landing.ejs", {
        isLandingPage: true,
        activeNav: "home",
        pageTitle: "Sarai — Your Next Stay, Made Simple"
    });
};

const home = async (req, res) => {
    const allListing = await Listing.find({})
        .populate("reviews")
        .sort({ _id: -1 })
        .lean();
    
    // Get user's wishlist for favorite button states
    let userWishlist = [];
    if (req.user) {
        const user = await User.findById(req.user._id).select('wishlist');
        userWishlist = user.wishlist?.map(id => id.toString()) || [];
    }
    
    res.render("home.ejs", { allListing, listingCategories: LISTING_CATEGORIES, userWishlist });
};

const newForm = (req, res) => {
    res.render("listings/new.ejs", { listingCategories: LISTING_CATEGORIES });
};

const show = async (req, res) => {
    const foundListing = await Listing.findById(req.params.id)
        .populate("owner")
        .populate({
            path: "reviews",
            populate: { path: "author" }
        });

    if (!foundListing) {
        throw new ExpressError(404, "Page Not Found");
    }

    const isOwner = req.user && foundListing.owner
        ? foundListing.owner._id.equals(req.user._id)
        : false;

    // Get user's wishlist for the save button state
    let userWishlist = [];
    if (req.user) {
        const user = await User.findById(req.user._id).select('wishlist');
        userWishlist = user.wishlist?.map(id => id.toString()) || [];
    }

    res.render("listings/show", { foundListing, isOwner, userWishlist });
};

const create = async (req, res) => {
    const listingData = { ...(req.body.listing || {}) };
    listingData.taxApplicable = normalizeTaxApplicable(listingData.taxApplicable);

    const uploadedImages = getUploadedImages(req.files);
    if (uploadedImages.length) {
        listingData.images = uploadedImages;
        listingData.image = uploadedImages[0];
    }

    if (!listingData.image?.url?.trim()) {
        delete listingData.image;
    }

    const newListing = new Listing({
        ...listingData,
        owner: req.user._id
    });

    await newListing.save();
    res.redirect("/listings");
};

const edit = (req, res) => {
    res.render("listings/edit", { foundListing: req.listing, listingCategories: LISTING_CATEGORIES });
};

const update = async (req, res) => {
    const listingData = { ...(req.body.listing || {}) };
    listingData.taxApplicable = normalizeTaxApplicable(listingData.taxApplicable);

    const uploadedImages = getUploadedImages(req.files);
    if (uploadedImages.length) {
        listingData.images = [...getExistingImages(req.listing), ...uploadedImages];
        listingData.image = listingData.images[0];
    }

    if (listingData.image && !listingData.image.url?.trim()) {
        delete listingData.image;
    }

    await Listing.findByIdAndUpdate(req.listing._id, listingData, { runValidators: true });

    res.redirect(`/listings/${req.listing._id}`);
};

const remove = async (req, res) => {
    await Listing.findByIdAndDelete(req.listing._id);
    res.redirect("/listings");
};

const about = (req, res) => {
    res.render("about.ejs");
};

module.exports = {
    landing,
    home,
    index,
    newForm,
    show,
    create,
    edit,
    update,
    remove,
    about
};
