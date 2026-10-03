const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const wishlistController = require("../controllers/wishlistController.js");

router.post("/favorite", isLoggedIn, wrapAsync(wishlistController.toggle));

// View user's wishlist
router.get("/", isLoggedIn, wrapAsync(wishlistController.index));

module.exports = router;

