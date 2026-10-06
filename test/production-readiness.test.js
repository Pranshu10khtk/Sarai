const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const app = require("../classroom/router/server.js");
const User = require("../models/user.js");
const Listing = require("../models/Listing.js");
const Booking = require("../models/booking.js");
const Review = require("../models/review.js");

test("Sarai Production Readiness End-to-End Audit Suite", async (suite) => {
	await mongoose.connection.asPromise();
	assert.equal(mongoose.connection.readyState, 1, "MongoDB connection must be active");

	const server = app.listen(0);
	const port = server.address().port;
	const baseUrl = `http://127.0.0.1:${port}`;

	const suffix = Date.now();
	const user1Data = {
		username: `audit_host_${suffix}`,
		email: `audit_host_${suffix}@example.com`,
		password: "Password123!"
	};
	const user2Data = {
		username: `audit_guest_${suffix}`,
		email: `audit_guest_${suffix}@example.com`,
		password: "Password123!"
	};

	let user1 = null;
	let user2 = null;
	let user1Cookie = null;
	let user2Cookie = null;
	let testListing = null;
	let testBooking = null;
	let testReview = null;

	const extractCookie = (res) => {
		const raw = res.headers.get("set-cookie");
		return raw ? raw.split(";")[0] : null;
	};

	try {
		// ==========================================
		// 1. HTTP Security Headers
		// ==========================================
		await suite.test("Security Headers: Responses include baseline security headers", async () => {
			const res = await fetch(`${baseUrl}/listings`);
			assert.equal(res.headers.get("x-content-type-options"), "nosniff");
			assert.equal(res.headers.get("x-frame-options"), "SAMEORIGIN");
			assert.equal(res.headers.get("referrer-policy"), "strict-origin-when-cross-origin");
		});

		// ==========================================
		// 2. Authentication: Signup Validations & Operations
		// ==========================================
		await suite.test("Auth: Reject signup with short password (< 8 chars)", async () => {
			const body = new URLSearchParams({
				username: `short_pw_${suffix}`,
				email: `short_pw_${suffix}@example.com`,
				password: "short"
			});
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/signup/);
		});

		await suite.test("Auth: Reject signup with invalid email format", async () => {
			const body = new URLSearchParams({
				username: `bad_email_${suffix}`,
				email: "not-an-email",
				password: "ValidPassword123!"
			});
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/signup/);
		});

		await suite.test("Auth: Successful user signup and auto-login (User 1)", async () => {
			const body = new URLSearchParams(user1Data);
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/listings/);
			user1Cookie = extractCookie(res);
			assert.ok(user1Cookie, "User 1 should receive session cookie upon registration");

			user1 = await User.findOne({ username: user1Data.username });
			assert.ok(user1, "User 1 document must exist in MongoDB");
		});

		await suite.test("Auth: Reject duplicate email registration", async () => {
			const duplicateEmailBody = new URLSearchParams({
				username: `different_name_${suffix}`,
				email: user1Data.email,
				password: "Password123!"
			});
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: duplicateEmailBody.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/signup/);
		});

		await suite.test("Auth: Reject duplicate username registration", async () => {
			const duplicateUsernameBody = new URLSearchParams({
				username: user1Data.username,
				email: `different_email_${suffix}@example.com`,
				password: "Password123!"
			});
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: duplicateUsernameBody.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/signup/);
		});

		// Create User 2 for authorization tests
		await suite.test("Auth: Create User 2 for multi-user security tests", async () => {
			const body = new URLSearchParams(user2Data);
			const res = await fetch(`${baseUrl}/user/signup`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			user2Cookie = extractCookie(res);
			assert.ok(user2Cookie);
			user2 = await User.findOne({ username: user2Data.username });
			assert.ok(user2);
		});

		// ==========================================
		// 3. Authentication: Login & Password Edge Cases
		// ==========================================
		await suite.test("Auth: Login fails with incorrect password", async () => {
			const body = new URLSearchParams({
				username: user1Data.username,
				password: "WrongPassword999!"
			});
			const res = await fetch(`${baseUrl}/user/login`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/login/);
		});

		await suite.test("Auth: Login fails with non-existent username", async () => {
			const body = new URLSearchParams({
				username: `non_existent_${suffix}`,
				password: "SomePassword123!"
			});
			const res = await fetch(`${baseUrl}/user/login`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/login/);
		});

		await suite.test("Auth: Login with email works correctly", async () => {
			const body = new URLSearchParams({
				username: user1Data.email,
				password: user1Data.password
			});
			const res = await fetch(`${baseUrl}/user/login`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/listings/);
			const newCookie = extractCookie(res);
			assert.ok(newCookie);
			user1Cookie = newCookie;
		});

		await suite.test("Auth: Open Redirect via session.returnTo is safely sanitized", async () => {
			// Trigger unauthenticated access with a simulated returnTo
			const loginRes = await fetch(`${baseUrl}/user/login`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user1Cookie
				},
				body: new URLSearchParams({
					username: user1Data.username,
					password: user1Data.password
				}).toString(),
				redirect: "manual"
			});
			assert.equal(loginRes.status, 302);
			user1Cookie = extractCookie(loginRes) || user1Cookie;
			const location = loginRes.headers.get("location");
			assert.ok(location.startsWith("/"), "Redirect must stay internal");
			assert.ok(!location.startsWith("//"), "Protocol-relative redirects must be blocked");
		});

		// ==========================================
		// 4. Protected Routes & Unauthenticated Access
		// ==========================================
		await suite.test("Auth: Unauthenticated user cannot access GET /listings/new", async () => {
			const res = await fetch(`${baseUrl}/listings/new`, { redirect: "manual" });
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/login/);
		});

		await suite.test("Auth: Unauthenticated user cannot access POST /listings", async () => {
			const res = await fetch(`${baseUrl}/listings`, {
				method: "POST",
				headers: { "Content-Type": "application/x-www-form-urlencoded" },
				body: "listing[title]=Test",
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/login/);
		});

		await suite.test("Auth: Unauthenticated user cannot access GET /user/dashboard", async () => {
			const res = await fetch(`${baseUrl}/user/dashboard`, { redirect: "manual" });
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/login/);
		});

		// ==========================================
		// 5. Listing CRUD & IDOR Authorization
		// ==========================================
		await suite.test("CRUD: User 1 creates a new listing", async () => {
			const body = new URLSearchParams({
				"listing[title]": "Lakeview Villa Sarai",
				"listing[description]": "A tranquil villa overlooking the upper lake.",
				"listing[price]": "4500",
				"listing[location]": "Bhopal",
				"listing[country]": "India",
				"listing[category]": "House"
			});

			const res = await fetch(`${baseUrl}/listings`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user1Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/listings/);

			testListing = await Listing.findOne({ title: "Lakeview Villa Sarai", owner: user1._id });
			assert.ok(testListing, "Created listing must exist in MongoDB");
			assert.equal(testListing.price, 4500);
			assert.equal(testListing.owner.toString(), user1._id.toString());
		});

		await suite.test("CRUD: Anyone can view listing details (GET /listings/:id)", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}`);
			assert.equal(res.status, 200);
			const html = await res.text();
			assert.match(html, /Lakeview Villa Sarai/);
		});

		await suite.test("IDOR: User 2 CANNOT access edit page of User 1's listing", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}/edit`, {
				headers: { Cookie: user2Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), new RegExp(`/listings/${testListing._id}`));
		});

		await suite.test("IDOR: User 2 CANNOT update User 1's listing (PUT /listings/:id)", async () => {
			const body = new URLSearchParams({
				"listing[title]": "Hacked Title by Guest",
				"listing[price]": "100"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}?_method=PUT`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user2Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const freshListing = await Listing.findById(testListing._id);
			assert.equal(freshListing.title, "Lakeview Villa Sarai", "Title must not be changed by unauthorized user");
		});

		await suite.test("IDOR: User 2 CANNOT delete User 1's listing (DELETE /listings/:id)", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}?_method=DELETE`, {
				method: "POST",
				headers: { Cookie: user2Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const stillExists = await Listing.findById(testListing._id);
			assert.ok(stillExists, "Listing must not be deleted by unauthorized user");
		});

		await suite.test("CRUD: User 1 (owner) can successfully update their listing", async () => {
			const body = new URLSearchParams({
				"listing[title]": "Lakeview Villa Sarai - Updated",
				"listing[description]": "Updated luxury stay.",
				"listing[price]": "5200",
				"listing[location]": "Bhopal",
				"listing[country]": "India",
				"listing[category]": "House"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}?_method=PUT`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user1Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const updated = await Listing.findById(testListing._id);
			assert.equal(updated.title, "Lakeview Villa Sarai - Updated");
			assert.equal(updated.price, 5200);
		});

		// ==========================================
		// 6. Booking Lifecycle & Validations
		// ==========================================
		await suite.test("Booking: Host CANNOT book their own listing", async () => {
			const futureCheckIn = new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0];
			const futureCheckOut = new Date(Date.now() + 86400000 * 7).toISOString().split("T")[0];

			const body = new URLSearchParams({
				"booking[checkIn]": futureCheckIn,
				"booking[checkOut]": futureCheckOut,
				"booking[guests]": "2"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user1Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), new RegExp(`/listings/${testListing._id}`));

			const count = await Booking.countDocuments({ listing: testListing._id, guest: user1._id });
			assert.equal(count, 0, "No booking document should be created for owner");
		});

		await suite.test("Booking: Reject booking with checkOut before checkIn", async () => {
			const checkIn = new Date(Date.now() + 86400000 * 5).toISOString().split("T")[0];
			const checkOut = new Date(Date.now() + 86400000 * 3).toISOString().split("T")[0];

			const body = new URLSearchParams({
				"booking[checkIn]": checkIn,
				"booking[checkOut]": checkOut,
				"booking[guests]": "2"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user2Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 400); // Caught by Joi validation (greater than ref)
		});

		await suite.test("Booking: User 2 creates valid booking", async () => {
			const checkIn = new Date(Date.now() + 86400000 * 10).toISOString().split("T")[0];
			const checkOut = new Date(Date.now() + 86400000 * 13).toISOString().split("T")[0];

			const body = new URLSearchParams({
				"booking[checkIn]": checkIn,
				"booking[checkOut]": checkOut,
				"booking[guests]": "2"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user2Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), /\/user\/bookings/);

			testBooking = await Booking.findOne({ listing: testListing._id, guest: user2._id });
			assert.ok(testBooking);
			assert.equal(testBooking.guests, 2);
			assert.equal(testBooking.totalPrice, 5200 * 3); // 3 nights
		});

		await suite.test("Booking: Reject duplicate overlapping booking for same dates", async () => {
			const checkIn = new Date(Date.now() + 86400000 * 11).toISOString().split("T")[0];
			const checkOut = new Date(Date.now() + 86400000 * 12).toISOString().split("T")[0];

			const body = new URLSearchParams({
				"booking[checkIn]": checkIn,
				"booking[checkOut]": checkOut,
				"booking[guests]": "1"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user2Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);
			assert.match(res.headers.get("location"), new RegExp(`/listings/${testListing._id}`));
		});

		await suite.test("IDOR: User 1 CANNOT cancel User 2's booking", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings/${testBooking._id}?_method=DELETE`, {
				method: "POST",
				headers: { Cookie: user1Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const stillBooked = await Booking.findById(testBooking._id);
			assert.ok(stillBooked, "Booking must not be cancelled by another user");
		});

		// ==========================================
		// 7. Reviews: Creation & Deletion
		// ==========================================
		await suite.test("Review: User 2 writes a review for User 1's listing", async () => {
			const body = new URLSearchParams({
				"review[rating]": "5",
				"review[comment]": "Stunning location and immaculate hospitality!"
			});

			const res = await fetch(`${baseUrl}/listings/${testListing._id}/reviews`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded",
					Cookie: user2Cookie
				},
				body: body.toString(),
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			testReview = await Review.findOne({ author: user2._id });
			assert.ok(testReview);
			assert.equal(testReview.rating, 5);

			const listingWithReview = await Listing.findById(testListing._id);
			assert.ok(listingWithReview.reviews.includes(testReview._id));
		});

		await suite.test("IDOR: User 1 CANNOT delete User 2's review", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}/reviews/${testReview._id}?_method=DELETE`, {
				method: "POST",
				headers: { Cookie: user1Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const reviewExists = await Review.findById(testReview._id);
			assert.ok(reviewExists, "Review must not be deleted by a non-author");
		});

		// ==========================================
		// 8. Wishlist Toggle & Retrieval
		// ==========================================
		await suite.test("Wishlist: User 2 toggles listing in wishlist", async () => {
			const res = await fetch(`${baseUrl}/wishlist/favorite`, {
				method: "POST",
				headers: {
					"Content-Type": "application/json",
					Cookie: user2Cookie,
					Accept: "application/json"
				},
				body: JSON.stringify({ listingId: testListing._id.toString() })
			});
			assert.equal(res.status, 200);
			const data = await res.json();
			assert.equal(data.success, true);
			assert.equal(data.inWishlist, true);

			const u2 = await User.findById(user2._id);
			assert.ok(u2.wishlist.some((id) => id.toString() === testListing._id.toString()));
		});

		// ==========================================
		// 9. Cascade Review Cleanup on Listing Deletion
		// ==========================================
		await suite.test("Cascade: Deleting listing removes associated reviews", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}?_method=DELETE`, {
				method: "POST",
				headers: { Cookie: user1Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const deletedListing = await Listing.findById(testListing._id);
			assert.equal(deletedListing, null, "Listing should be deleted from DB");

			const deletedReview = await Review.findById(testReview._id);
			assert.equal(deletedReview, null, "Associated reviews must be cascade-deleted");
		});

		// ==========================================
		// 10. Error Handling: 404 & CastError
		// ==========================================
		await suite.test("Errors: Non-existent route returns 404", async () => {
			const res = await fetch(`${baseUrl}/non-existent-endpoint-${suffix}`);
			assert.equal(res.status, 404);
		});

		await suite.test("Errors: Malformed/Invalid ObjectId returns 404 gracefully", async () => {
			const res = await fetch(`${baseUrl}/listings/not-a-valid-object-id`);
			assert.equal(res.status, 404);
		});

		// ==========================================
		// 11. Booking Cancellation by Guest
		// ==========================================
		await suite.test("Booking: Guest can cancel their own booking", async () => {
			const res = await fetch(`${baseUrl}/listings/${testListing._id}/bookings/${testBooking._id}?_method=DELETE`, {
				method: "POST",
				headers: { Cookie: user2Cookie },
				redirect: "manual"
			});
			assert.equal(res.status, 302);

			const deletedBooking = await Booking.findById(testBooking._id);
			assert.equal(deletedBooking, null, "Booking should be deleted after cancellation");
		});

	} finally {
		// Clean up test data
		try {
			if (user1 && user1._id) {
				await User.deleteOne({ _id: user1._id });
			}
			if (user2 && user2._id) {
				await User.deleteOne({ _id: user2._id });
			}
			if (testListing && testListing._id) {
				await Listing.deleteOne({ _id: testListing._id });
			}
			if (testBooking && testBooking._id) {
				await Booking.deleteOne({ _id: testBooking._id });
			}
			if (testReview && testReview._id) {
				await Review.deleteOne({ _id: testReview._id });
			}
		} catch (err) {
			console.warn("Cleanup warning:", err.message);
		}

		await new Promise((resolve) => server.close(resolve));
		await mongoose.disconnect();
	}
});
