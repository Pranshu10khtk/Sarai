const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const {
    validateReview,
    isLoggedIn,
    isReviewAuthor
} = require("../middleware.js");
const reviewController = require("../controllers/reviewController.js");

router.route("/")
    .post(
        isLoggedIn,
        validateReview,
        wrapAsync(reviewController.create)
    );

router.route("/:reviewId")
    .delete(
        isLoggedIn,
        wrapAsync(isReviewAuthor),
        wrapAsync(reviewController.remove)
    );

module.exports = router;
