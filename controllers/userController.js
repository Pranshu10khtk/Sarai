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

const signup = async (req, res, next) => {
    try {
        const { username, email, password } = req.body;
        const newUser = new User({ username, email });
        const registeredUser = await User.register(newUser, password);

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
    const redirectUrl = req.session.returnTo || "/listings";
    delete req.session.returnTo;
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

