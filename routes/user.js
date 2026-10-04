const express = require("express");
const passport = require("passport");
const wrapAsync = require("../utils/wrapAsync.js");
const userController = require("../controllers/userController.js");
const bookingController = require("../controllers/bookingController.js");
const { isLoggedIn } = require("../middleware.js");

const router = express.Router();

router.get("/bookings", isLoggedIn, wrapAsync(bookingController.index));
router.get("/wishlist", isLoggedIn, (req, res) => res.redirect("/wishlist"));

router.get("/facebook", userController.facebookSignup);
router.post("/logout", userController.logout);

router.route("/signup")
    .get(userController.showSignup)
    .post(wrapAsync(userController.signup));

router.route("/login")
    .get(userController.showLogin)
    .post(
        passport.authenticate("local", {
            failureRedirect: "/user/login",
            failureFlash: true
        }),
        userController.login
    );

module.exports = router;
