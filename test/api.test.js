const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const app = require("../classroom/router/server.js");
const User = require("../models/user.js");
const Listing = require("../models/Listing.js");
const Booking = require("../models/booking.js");
const Review = require("../models/review.js");

test("Sarai JSON API End-to-End Test Suite", async (suite) => {
	await mongoose.connection.asPromise();
	assert.equal(mongoose.connection.readyState, 1, "MongoDB connection must be active");

	const server = app.listen(0);
	const port = server.address().port;
	const baseUrl = `http://127.0.0.1:${port}`;
	const suffix = Date.now();

	const hostCreds = {
		username: `api_host_${suffix}`,
		email: `api_host_${suffix}@example.com`,
		password: "Password123!"
	};
	const guestCreds = {
		username: `api_guest_${suffix}`,
		email: `api_guest_${suffix}@example.com`,
		password: "Password123!"
	};

	let hostCookie = null;
	let guestCookie = null;
	let hostUser = null;
	let guestUser = null;
	let createdListingId = null;
	let createdBookingId = null;
	let createdReviewId = null;

	const extractCookie = (res) => {
		const raw = res.headers.get("set-cookie");
		return raw ? raw.split(";")[0] : null;
	};

	const apiFetch = (path, { method = "GET", body, cookie } = {}) => {
		const headers = { Accept: "application/json" };
		if (cookie) headers.Cookie = cookie;
		if (body !== undefined) headers["Content-Type"] = "application/json";
		return fetch(`${baseUrl}${path}`, {
			method,
			headers,
			body: body !== undefined ? JSON.stringify(body) : undefined
		});
	};

	try {
		await suite.test("GET /api/config returns public config without secrets", async () => {
			const res = await apiFetch("/api/config");
			assert.equal(res.status, 200);
			const data = await res.json();
			assert.ok(Array.isArray(data.listingCategories));
			assert.ok(data.listingCategories.includes("Hotel"));
			assert.equal(typeof data.mapToken, "string");
			assert.equal("API_SECRET" in data, false);
			assert.equal("SESSION_SECRET" in data, false);
			assert.equal("ATLASDB_URL" in data, false);
		});

		await suite.test("GET /api/auth/me returns null when logged out", async () => {
			const res = await apiFetch("/api/auth/me");
			assert.equal(res.status, 200);
			const data = await res.json();
			assert.equal(data.user, null);
		});

		await suite.test("Protected API routes return 401 JSON when unauthenticated", async () => {
			for (const [method, path] of [
				["POST", "/api/listings"],
				["GET", "/api/bookings"],
				["GET", "/api/wishlist"],
				["GET", "/api/users/dashboard"]
			]) {
				const res = await apiFetch(path, { method });
				assert.equal(res.status, 401, `${method} ${path} must return 401`);
				const data = await res.json();
				assert.equal(data.error, true);
			}
		});

		await suite.test("POST /api/auth/signup validates and creates host & guest users", async () => {
			const badRes = await apiFetch("/api/auth/signup", {
				method: "POST",
				body: { username: "ab", email: "bad", password: "123" }
			});
			assert.equal(badRes.status, 400);

			const hostRes = await apiFetch("/api/auth/signup", { method: "POST", body: hostCreds });
			assert.equal(hostRes.status, 201);
			hostCookie = extractCookie(hostRes);
			assert.ok(hostCookie);
			const hostData = await hostRes.json();
			assert.equal(hostData.user.username, hostCreds.username);
			hostUser = await User.findById(hostData.user._id);

			const dupRes = await apiFetch("/api/auth/signup", { method: "POST", body: hostCreds });
			assert.equal(dupRes.status, 409);

			const guestRes = await apiFetch("/api/auth/signup", { method: "POST", body: guestCreds });
			assert.equal(guestRes.status, 201);
			guestCookie = extractCookie(guestRes);
			const guestData = await guestRes.json();
			guestUser = await User.findById(guestData.user._id);
		});

		await suite.test("POST /api/auth/login supports email or username & GET /api/auth/me persists", async () => {
			const failRes = await apiFetch("/api/auth/login", {
				method: "POST",
				body: { identifier: hostCreds.email, password: "WrongPassword!" }
			});
			assert.equal(failRes.status, 401);

			const okRes = await apiFetch("/api/auth/login", {
				method: "POST",
				body: { identifier: hostCreds.email, password: hostCreds.password }
			});
			assert.equal(okRes.status, 200);
			hostCookie = extractCookie(okRes) || hostCookie;

			const meRes = await apiFetch("/api/auth/me", { cookie: hostCookie });
			assert.equal(meRes.status, 200);
			const meData = await meRes.json();
			assert.equal(meData.user.username, hostCreds.username);
		});

		await suite.test("POST /api/listings & GET /api/listings (search + filter)", async () => {
			const createRes = await apiFetch("/api/listings", {
				method: "POST",
				cookie: hostCookie,
				body: {
					title: `API Villa ${suffix}`,
					description: "Serene courtyard villa near the lake",
					price: 4000,
					location: "Udaipur",
					country: "India",
					category: "House",
					taxApplicable: true,
					taxRate: 10
				}
			});
			assert.equal(createRes.status, 201);
			const created = await createRes.json();
			createdListingId = created.listing._id;
			assert.equal(created.listing.taxApplicable, true);
			assert.equal(created.listing.taxRate, 10);

			const searchRes = await apiFetch(`/api/listings?q=Udaipur&category=House&includeTax=1&minPrice=4200&maxPrice=4500`, {
				cookie: guestCookie
			});
			assert.equal(searchRes.status, 200);
			const searchData = await searchRes.json();
			assert.ok(searchData.listings.some((l) => l._id === createdListingId));
		});

		await suite.test("PUT /api/listings/:id enforces ownership (403 for guest, 200 for host)", async () => {
			const guestEdit = await apiFetch(`/api/listings/${createdListingId}`, {
				method: "PUT",
				cookie: guestCookie,
				body: { title: "Hijacked", price: 1 }
			});
			assert.equal(guestEdit.status, 403);

			const hostEdit = await apiFetch(`/api/listings/${createdListingId}`, {
				method: "PUT",
				cookie: hostCookie,
				body: {
					title: `API Villa Updated ${suffix}`,
					description: "Updated description",
					price: 4500,
					location: "Udaipur",
					country: "India",
					category: "House",
					taxApplicable: true,
					taxRate: 10
				}
			});
			assert.equal(hostEdit.status, 200);
			const updated = await hostEdit.json();
			assert.equal(updated.listing.price, 4500);
		});

		await suite.test("Bookings API: owner guard, valid booking, overlap 409, IDOR 403", async () => {
			const checkIn = new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0];
			const checkOut = new Date(Date.now() + 86400000 * 12).toISOString().split("T")[0];

			const selfRes = await apiFetch(`/api/listings/${createdListingId}/bookings`, {
				method: "POST",
				cookie: hostCookie,
				body: { checkIn, checkOut, guests: 2 }
			});
			assert.equal(selfRes.status, 400);

			const bookRes = await apiFetch(`/api/listings/${createdListingId}/bookings`, {
				method: "POST",
				cookie: guestCookie,
				body: { checkIn, checkOut, guests: 2 }
			});
			assert.equal(bookRes.status, 201);
			const bookData = await bookRes.json();
			createdBookingId = bookData.booking._id;
			assert.equal(bookData.nights, 2);
			assert.equal(bookData.booking.totalPrice, 9900); // 4500*2 + 10%

			const overlapRes = await apiFetch(`/api/listings/${createdListingId}/bookings`, {
				method: "POST",
				cookie: guestCookie,
				body: { checkIn, checkOut, guests: 1 }
			});
			assert.equal(overlapRes.status, 409);

			const hostCancel = await apiFetch(`/api/bookings/${createdBookingId}`, {
				method: "DELETE",
				cookie: hostCookie
			});
			assert.equal(hostCancel.status, 403);
		});

		await suite.test("Reviews API: create, IDOR 403, delete", async () => {
			const revRes = await apiFetch(`/api/listings/${createdListingId}/reviews`, {
				method: "POST",
				cookie: guestCookie,
				body: { rating: 5, comment: "Wonderful stay!" }
			});
			assert.equal(revRes.status, 201);
			const revData = await revRes.json();
			createdReviewId = revData.review._id;

			const hostDel = await apiFetch(`/api/listings/${createdListingId}/reviews/${createdReviewId}`, {
				method: "DELETE",
				cookie: hostCookie
			});
			assert.equal(hostDel.status, 403);

			const guestDel = await apiFetch(`/api/listings/${createdListingId}/reviews/${createdReviewId}`, {
				method: "DELETE",
				cookie: guestCookie
			});
			assert.equal(guestDel.status, 200);
			createdReviewId = null;
		});

		await suite.test("Wishlist & Dashboard APIs work properly", async () => {
			const addRes = await apiFetch("/api/wishlist/toggle", {
				method: "POST",
				cookie: guestCookie,
				body: { listingId: createdListingId }
			});
			assert.equal(addRes.status, 200);
			assert.equal((await addRes.json()).inWishlist, true);

			const listRes = await apiFetch("/api/wishlist", { cookie: guestCookie });
			assert.equal(listRes.status, 200);
			const listData = await listRes.json();
			assert.ok(listData.wishlist.some((l) => l._id === createdListingId));

			const dashRes = await apiFetch("/api/users/dashboard", { cookie: hostCookie });
			assert.equal(dashRes.status, 200);
			const dashData = await dashRes.json();
			assert.equal(dashData.isHost, true);
			assert.ok(dashData.userListings.some((l) => l._id === createdListingId));
		});

		await suite.test("API cleanup: cancel booking, delete listing, logout", async () => {
			const cancelRes = await apiFetch(`/api/bookings/${createdBookingId}`, {
				method: "DELETE",
				cookie: guestCookie
			});
			assert.equal(cancelRes.status, 200);
			createdBookingId = null;

			const delListingRes = await apiFetch(`/api/listings/${createdListingId}`, {
				method: "DELETE",
				cookie: hostCookie
			});
			assert.equal(delListingRes.status, 200);
			createdListingId = null;

			const logoutRes = await apiFetch("/api/auth/logout", {
				method: "POST",
				cookie: hostCookie
			});
			assert.equal(logoutRes.status, 200);

			const meAfter = await apiFetch("/api/auth/me", { cookie: hostCookie });
			assert.equal((await meAfter.json()).user, null);
		});

		await suite.test("Unknown /api route and invalid ObjectId return 404 JSON", async () => {
			const r1 = await apiFetch("/api/does-not-exist");
			assert.equal(r1.status, 404);
			assert.equal((await r1.json()).error, true);

			const r2 = await apiFetch("/api/listings/not-an-id");
			assert.equal(r2.status, 404);
			assert.equal((await r2.json()).error, true);
		});
	} finally {
		try {
			if (createdReviewId) await Review.deleteOne({ _id: createdReviewId });
			if (createdBookingId) await Booking.deleteOne({ _id: createdBookingId });
			if (createdListingId) await Listing.deleteOne({ _id: createdListingId });
			if (hostUser?._id) await User.deleteOne({ _id: hostUser._id });
			if (guestUser?._id) await User.deleteOne({ _id: guestUser._id });
		} catch (e) {
			console.warn("API test cleanup warning:", e.message);
		}
		await new Promise((resolve) => server.close(resolve));
		await mongoose.disconnect();
	}
});
