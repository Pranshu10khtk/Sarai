if (process.env.NODE_ENV !== "production") {
	require("dotenv").config();
}

const express = require("express");
const mongoose = require("mongoose");
const dns = require("dns");
try {
	const currentServers = dns.getServers().filter((s) => !s.startsWith("127."));
	if (currentServers.length === 0 && process.platform === "win32") {
		const { execSync } = require("child_process");
		const out = execSync("netsh interface ipv4 show dnsservers", { timeout: 10000 }).toString();
		const ips = [...out.matchAll(/\b(?:\d{1,3}\.){3}\d{1,3}\b/g)]
			.map((m) => m[0])
			.filter((ip) => !ip.startsWith("127.") && ip !== "0.0.0.0" && ip !== "255.255.255.255");
		const uniqueIps = [...new Set(ips)];
		if (uniqueIps.length > 0) {
			dns.setServers(uniqueIps);
		}
	}
} catch (e) {
	// Fall back to default system DNS
}
const path = require("path");
const cookieParser = require("cookie-parser");
const session = require("express-session");
const connectMongo = require("connect-mongo");
const MongoStore = connectMongo.create ? connectMongo : (connectMongo.MongoStore || connectMongo.default || connectMongo);
const flash = require("connect-flash");
const methodOverride = require("method-override");
const ejsMate = require("ejs-mate");
const ExpressError = require("../../utils/ExpressError.js");
const listingRoutes = require("../../routes/listing.js");
const reviewsRoutes = require("../../routes/review.js");
const listingController = require("../../controllers/listingController.js");
const bookingRoutes = require("../../routes/booking.js");
const wishlistRoutes = require("../../routes/wishlist.js");
const escapeMongoCredentialAtSigns = require("../../utils/escapeMongoUri.js");
const dashboardRoutes = require("../../routes/dashboard.js");

const app = express();
const isProduction = process.env.NODE_ENV === "production";
if (isProduction) {
	app.set("trust proxy", 1);
}

app.use((req, res, next) => {
	res.setHeader("X-Content-Type-Options", "nosniff");
	res.setHeader("X-Frame-Options", "SAMEORIGIN");
	res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
	next();
});

app.locals.sessionUser = null;
app.locals.success = [];
app.locals.error = [];

const ROOT = path.join(__dirname, "../..");
const rawDbUrl = process.env.ATLASDB_URL || process.env.databaselink || "mongodb://127.0.0.1:27017/majorproject";
const dbUrl = escapeMongoCredentialAtSigns(rawDbUrl);
const SESSION_SECRET = process.env.SESSION_SECRET || "development-session-secret";

const passport = require("passport");
const LocalStrategy = require("passport-local").Strategy;
const User = require("../../models/user.js");
const userRoutes = require("../../routes/user.js");

mongoose.connect(dbUrl)
	.then(() => console.log("Connected to MongoDB Atlas"))
	.catch((err) => {
		const details = err.name === "MongoParseError"
			? "Invalid MongoDB URI format."
			: err.name === "MongoServerSelectionError"
				? "Could not reach MongoDB. Check DNS, network access, and Atlas IP access."
				: `Connection could not be established${err.code ? ` (${err.code})` : ""}.`;
		console.warn(`MongoDB connection failed (${err.name}): ${details}. Continuing without a database connection.`);
	});

app.set("view engine", "ejs");
app.set("views", path.join(ROOT, "views"));
app.engine("ejs", ejsMate);
app.use(express.urlencoded({ extended: true }));
app.use(express.json());
app.use(methodOverride("_method"));
app.use(express.static(path.join(ROOT, "public")));

// Reusing Mongoose's existing MongoClient connection to avoid duplicate connection pools
const storeOptions = {
	collectionName: "sessions",
	touchAfter: 24 * 3600
};

if (mongoose.connection) {
	storeOptions.clientPromise = mongoose.connection.asPromise().then((conn) => conn.getClient());
} else {
	storeOptions.mongoUrl = dbUrl;
}

const store = MongoStore.create(storeOptions);

store.on("error", (err) => {
	console.error("SESSION STORE ERROR:", err);
});

const sessionOptions = {
	store,
	secret: SESSION_SECRET,
	resave: false,
	saveUninitialized: false,
	cookie: {
		httpOnly: true,
		secure: isProduction,
		sameSite: "lax",
		maxAge: 7 * 24 * 60 * 60 * 1000
	}
};

app.use(cookieParser(SESSION_SECRET));
app.use(session(sessionOptions));


//for user password
app.use(passport.initialize());
app.use(passport.session());
passport.use(new LocalStrategy(async (identifier, password, done) => {
	try {
		if (typeof identifier !== "string" || !identifier.trim() || typeof password !== "string") {
			return done(null, false, { message: "Enter your username or email and password." });
		}
		const normalizedIdentifier = identifier.trim();
		const user = await User.findOne({
			$or: [
				{ username: normalizedIdentifier },
				{ email: normalizedIdentifier.toLowerCase() }
			]
		});

		if (!user) {
			return done(null, false, { message: "Enter your username or email and password." });
		}

		return User.authenticate()(user.username, password, (error, authenticatedUser, info) => {
			if (error) return done(error);
			if (!authenticatedUser) {
				return done(null, false, info || { message: "Enter your username or email and password." });
			}
			return done(null, authenticatedUser);
		});
	} catch (error) {
		return done(error);
	}
}));

passport.serializeUser(User.serializeUser());
passport.deserializeUser(User.deserializeUser());


app.use(flash());
app.use((req, res, next) => {
	res.locals.success = req.flash("success");
	res.locals.error = req.flash("error");
	res.locals.sessionUser = req.user || null;
	next();
});

if (!isProduction) {
	app.get("/demouser", async (req, res) => {
		try {
			let existingUser = await User.findOne({ username: "promythes" });
			if (existingUser) {
				return res.send(existingUser);
			}

			let fakeUser = new User({
				email: "my@gmail.com",
				username : "promythes"
			});

			let registereduser = await User.register(fakeUser, "helloworld");
			res.send(registereduser);
		} catch (err) {
			res.status(500).send({ error: err.message });
		}
	});
}


const classroomRouter = express.Router();

classroomRouter.get("/", (req, res) => {
	res.json({
		message: "Classroom router is working",
		routes: ["/classroom/cookie", "/classroom/stateful", "/classroom/stateless", "/classroom/session", "/classroom/flash", "/classroom/flash/failure"]
	});
});

// Stateful example: the server remembers the counter in req.session.
classroomRouter.get("/stateful", (req, res) => {
	req.session.statefulVisits = (req.session.statefulVisits || 0) + 1;
	res.json({
		protocol: "stateful",
		visits: req.session.statefulVisits,
		message: "This value is stored on the server-side session."
	});
});

// Stateless example: the client sends the cookie value on every request.
classroomRouter.get("/stateless", (req, res) => {
	const visits = Number(req.signedCookies.statelessVisits || 0) + 1;
	res.cookie("statelessVisits", String(visits), {
		signed: true,
		httpOnly: true,
		maxAge: 1000 * 60 * 60
	});
	res.json({
		protocol: "stateless",
		visits,
		message: "This value is carried by the client cookie; the server does not store the counter."
	});
});

classroomRouter.get("/cookie", (req, res) => {
	const theme = req.signedCookies.theme || "light";
	res.cookie("theme", theme === "light" ? "dark" : "light", {
		signed: true,
		httpOnly: true,
		maxAge: 1000 * 60 * 60 * 24 * 30
	});
	res.json({
		currentTheme: theme,
		nextTheme: theme === "light" ? "dark" : "light",
		message: "A signed web cookie was read and updated."
	});
});

classroomRouter.get("/session", (req, res) => {
	req.session.user = req.session.user || { id: 1, name: "Classroom learner" };
	res.json({
		sessionId: req.sessionID,
		user: req.session.user,
		message: "Session information is stored server-side and associated with this session cookie."
	});
});

classroomRouter.get("/flash", (req, res) => {
	req.flash("success", "Flash message stored in the session.");
	res.redirect("/listings");
});

classroomRouter.get("/flash/failure", (req, res) => {
	req.flash("error", "Flash failure message stored in the session.");
	res.redirect("/listings");
});

app.get("/", listingController.landing);
app.get("/about", listingController.about);
app.get("/about-us", (req, res) => res.redirect("/about"));
app.use("/classroom", classroomRouter);
app.use("/user", userRoutes);
app.use("/user", dashboardRoutes);
app.use("/listings", listingRoutes);
app.use("/listings/:id/reviews", reviewsRoutes);
app.use("/listings/:id/bookings", bookingRoutes);
app.use("/wishlist", wishlistRoutes);

app.use((req, res, next) => next(new ExpressError(404, "Page Not Found")));
app.use((err, req, res, next) => {
	const statusCode = err.statusCode
		|| (err.name === "CastError" ? 404 : 0)
		|| (err.name === "MulterError" ? 400 : 500);

	if (statusCode >= 500) {
		console.error(err);
	}

	const message = statusCode === 404
		? "The page you requested does not exist."
		: statusCode === 500
			? "Something went wrong on the server."
			: err.message;
	res.locals.sessionUser = res.locals.sessionUser || (req.user || null);
	res.locals.success = res.locals.success || [];
	res.locals.error = res.locals.error || [];
	res.status(statusCode).render("errors/404", { statusCode, message });
});

const PORT = process.env.PORT || 8080;
if (require.main === module) {
	app.listen(PORT, () => console.log(`server is listening to the port ${PORT}`));
}

module.exports = app;


