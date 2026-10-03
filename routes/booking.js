const express = require("express");
const router = express.Router({ mergeParams: true });
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn, validateBooking } = require("../middleware.js");
const bookingController = require("../controllers/bookingController.js");

router.post(
    "/",
    isLoggedIn,
    validateBooking,
    wrapAsync(bookingController.create)
);

router.delete(
    "/:bookingId",
    isLoggedIn,
    wrapAsync(bookingController.remove)
);

module.exports = router;

