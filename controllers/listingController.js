const ExpressError = require("../utils/ExpressError.js");
const Listing = require("../models/Listing.js");

const index = async (req, res) => {
    const allListing = await Listing.find({}).lean();
    res.render("listings/index.ejs", { allListing });
};

const newForm = (req, res) => {
    res.render("listings/new.ejs");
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

    res.render("listings/show", { foundListing, isOwner });
};

const create = async (req, res) => {
    const listingData = { ...(req.body.listing || {}) };

    if (req.file) {
        listingData.image = {
            filename: req.file.filename,
            url: `/uploads/${req.file.filename}`
        };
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
    res.render("listings/edit", { foundListing: req.listing });
};

const update = async (req, res) => {
    const listingData = { ...(req.body.listing || {}) };

    if (req.file) {
        listingData.image = {
            filename: req.file.filename,
            url: `/uploads/${req.file.filename}`
        };
    }

    await Listing.findByIdAndUpdate(req.listing._id, listingData, { runValidators: true });

    res.redirect(`/listings/${req.listing._id}`);
};

const remove = async (req, res) => {
    await Listing.findByIdAndDelete(req.listing._id);
    res.redirect("/listings");
};

module.exports = {
    index,
    newForm,
    show,
    create,
    edit,
    update,
    remove
};
