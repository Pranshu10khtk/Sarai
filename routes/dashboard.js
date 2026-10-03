const express = require("express");
const router = express.Router();
const wrapAsync = require("../utils/wrapAsync.js");
const { isLoggedIn } = require("../middleware.js");
const dashboardController = require("../controllers/dashboardController.js");

router.get("/dashboard", isLoggedIn, wrapAsync(dashboardController.dashboard));

module.exports = router;