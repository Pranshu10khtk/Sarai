const express = require("express");
const passport = require("passport");
const User = require("../../../models/user.js");

const router = express.Router();

router.get("/signup", (req, res) => {
    res.render("users/signup");
});

router.get("/login", (req, res) => {
    res.render("users/login");
});

router.get("/facebook", (req, res) => {
    req.flash("error", "Facebook sign in needs OAuth credentials before it can be enabled.");
    res.redirect("/user/signup");
});

router.post("/signup", async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);

        req.login(registeredUser, (loginError) => {
            if (loginError) return next(loginError);
            req.flash("success", "Welcome to Sarai. Your stay starts here.");
            res.redirect("/listings");
        });
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/user/signup");
    }
});

router.post("/login", passport.authenticate("local", {
    failureRedirect: "/user/login",
    failureFlash: true
}), (req, res) => {
    req.flash("success", "Welcome back to Sarai.");
    res.redirect("/listings");
});

module.exports = router;
