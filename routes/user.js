const express = require("express");
const passport = require("passport");
const wrapAsync = require("../utils/wrapAsync.js");
const userController = require("../controllers/userController.js");

const router = express.Router();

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
