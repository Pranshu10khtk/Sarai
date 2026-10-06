const User = require("../models/user.js");

const showSignup = (req, res) => {
    res.render("users/signup");
};

const showLogin = (req, res) => {
    res.render("users/login");
};

const facebookSignup = (req, res) => {
    req.flash("error", "Facebook sign in needs OAuth credentials before it can be enabled.");
    res.redirect("/user/signup");
};

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const signup = async (req, res, next) => {
    try {
        const { username, email, password } = req.body || {};

        const cleanUsername = typeof username === "string" ? username.trim() : "";
        const cleanEmail = typeof email === "string" ? email.trim().toLowerCase() : "";
        const cleanPassword = typeof password === "string" ? password : "";

        if (!cleanUsername || cleanUsername.length < 3) {
            req.flash("error", "Username must be at least 3 characters long.");
            return res.redirect("/user/signup");
        }

        if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
            req.flash("error", "Please provide a valid email address.");
            return res.redirect("/user/signup");
        }

        if (!cleanPassword || cleanPassword.length < 8) {
            req.flash("error", "Password must be at least 8 characters long.");
            return res.redirect("/user/signup");
        }

        const existingUserByEmail = await User.findOne({ email: cleanEmail });
        if (existingUserByEmail) {
            req.flash("error", "An account with that email address already exists.");
            return res.redirect("/user/signup");
        }

        const newUser = new User({ username: cleanUsername, email: cleanEmail });
        const registeredUser = await User.register(newUser, cleanPassword);

        req.login(registeredUser, (loginError) => {
            if (loginError) {
                req.flash("error", "Your account was created, but automatic login failed. Please log in.");
                return res.redirect("/user/login");
            }

            req.flash("success", "Welcome to Sarai. Your stay starts here.");
            res.redirect("/listings");
        });
    } catch (error) {
        req.flash("error", error.message);
        res.redirect("/user/signup");
    }
};

const login = (req, res) => {
    req.flash("success", "Welcome back to Sarai.");
    let redirectUrl = req.session.returnTo || "/listings";
    delete req.session.returnTo;
    if (typeof redirectUrl !== "string" || !redirectUrl.startsWith("/") || redirectUrl.startsWith("//")) {
        redirectUrl = "/listings";
    }
    res.redirect(redirectUrl);
};

const logout = (req, res, next) => {
    req.logout((error) => {
        if (error) return next(error);

        req.flash("success", "You have been logged out successfully.");
        res.redirect("/listings");
    });
};

module.exports = {
    showSignup,
    showLogin,
    facebookSignup,
    signup,
    login,
    logout
};

