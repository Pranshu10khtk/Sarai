const express = require("express");
const path = require("path");
const multer = require("multer");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { storage } = require("../cloudConfig.js");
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

        callback(new Error("Only JPG, JPEG, and PNG images are allowed."));
    }
});

const uploadListingImages = (req, res, next) => {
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
        req.flash("error", message);

        if (req.params.id) {
            return res.redirect(`/listings/${req.params.id}/edit`);
        }

        return res.redirect("/listings/new");
    });
};
const { validateListing, isLoggedIn, isOwner } = require("../middleware.js");
const listingController = require("../controllers/listingController.js");


router.get("/new", isLoggedIn, listingController.newForm);

router.route("/")
    .get(wrapAsync(listingController.index))
    .post(
        isLoggedIn,
        uploadListingImages,
        validateListing,
        wrapAsync(listingController.create)
    );

router.route("/:id")
    .get(wrapAsync(listingController.show))
    .put(
        isLoggedIn,
        wrapAsync(isOwner),
        uploadListingImages,
        validateListing,
        wrapAsync(listingController.update)
    )
    .delete(
        isLoggedIn,
        wrapAsync(isOwner),
        wrapAsync(listingController.remove)
    );

router.route("/:id/edit")
    .get(
        isLoggedIn,
        wrapAsync(isOwner),
        listingController.edit
    );

module.exports = router;
