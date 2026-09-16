const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const imageUpload = require("../utils/upload.js");
const { validateListing, isLoggedIn, isOwner } = require("../middleware.js");
const listingController = require("../controllers/listingController.js");

router.get("/new", isLoggedIn, listingController.newForm);

router.route("/")
    .get(wrapAsync(listingController.index))
    .post(
        isLoggedIn,
        imageUpload.single("listingImage"),
        validateListing,
        wrapAsync(listingController.create)
    );

router.route("/:id")
    .get(wrapAsync(listingController.show))
    .put(
        isLoggedIn,
        wrapAsync(isOwner),
        imageUpload.single("listingImage"),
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
