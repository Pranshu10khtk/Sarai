const assert = require("node:assert/strict");
const test = require("node:test");
const mongoose = require("mongoose");
const User = require("../models/user.js");

test("MongoDB-backed session verification suite", async (t) => {
	// 1. Load app and wait for Mongoose connection
	const app = require("../classroom/router/server.js");
	await mongoose.connection.asPromise();
	assert.equal(mongoose.connection.readyState, 1, "Mongoose should be connected to MongoDB Atlas");

	// 2. Setup a dedicated test user
	const testUsername = "session_atlas_tester_" + Date.now();
	const testPassword = "atlasPassword123!";
	const testEmail = `${testUsername}@example.com`;

	let user = await User.findOne({ username: testUsername });
	if (!user) {
		const newUser = new User({ username: testUsername, email: testEmail });
		user = await User.register(newUser, testPassword);
	}

	// 3. Start ephemeral server
	const server = app.listen(0);
	const port = server.address().port;
	const baseUrl = `http://127.0.0.1:${port}`;

	let sessionCookie = null;
	let extractedSessionId = null;

	try {
		// Subtest 1: Unauthenticated access to protected route
		await t.test("Unauthenticated user cannot access protected route (/user/bookings)", async () => {
			const res = await fetch(`${baseUrl}/user/bookings`, {
				redirect: "manual"
			});
			assert.equal(res.status, 302, "Should redirect unauthenticated request");
			assert.match(res.headers.get("location") || "", /\/user\/login/, "Redirect should point to login page");
		});

		// Subtest 2: User can log in and receives session cookie
		await t.test("User can log in and session cookie is issued", async () => {
			const params = new URLSearchParams({
				username: testUsername,
				password: testPassword
			});

			const res = await fetch(`${baseUrl}/user/login`, {
				method: "POST",
				headers: {
					"Content-Type": "application/x-www-form-urlencoded"
				},
				body: params.toString(),
				redirect: "manual"
			});

			assert.equal(res.status, 302, "Login should redirect on success");
			const setCookie = res.headers.get("set-cookie");
			assert.ok(setCookie, "Response should include Set-Cookie header");
			assert.match(setCookie, /connect\.sid=/i, "Set-Cookie should contain connect.sid");

			sessionCookie = setCookie.split(";")[0]; // e.g. connect.sid=s%3A<id>.<sig>
			const sidMatch = sessionCookie.match(/connect\.sid=s%3A([^.]+)/);
			if (sidMatch) {
				extractedSessionId = decodeURIComponent(sidMatch[1]);
			}
		});

		// Subtest 3: Session is persisted in MongoDB Atlas
		await t.test("Session document is created in MongoDB Atlas sessions collection", async () => {
			assert.ok(extractedSessionId, "Extracted session ID should exist");

			const sessionDoc = await mongoose.connection.collection("sessions").findOne({
				_id: extractedSessionId
			});

			assert.ok(sessionDoc, "Session document must exist in MongoDB Atlas 'sessions' collection");
			assert.ok(sessionDoc.expires, "Session document must have an expires date");

			const sessionData = typeof sessionDoc.session === "string"
				? JSON.parse(sessionDoc.session)
				: sessionDoc.session;

			assert.ok(sessionData.passport, "Session data must contain passport information");
			assert.equal(
				sessionData.passport.user,
				testUsername,
				"Session passport user should match logged-in user username"
			);
		});

		// Subtest 4: req.user works and protected routes are accessible
		await t.test("req.user works and protected route is accessible with session cookie", async () => {
			const res = await fetch(`${baseUrl}/user/bookings`, {
				headers: {
					Cookie: sessionCookie
				},
				redirect: "manual"
			});

			assert.equal(res.status, 200, "Should successfully load protected route with session cookie");
		});

		// Subtest 5: Session survives normal page navigation and browser refresh
		await t.test("Session survives page navigation and multiple requests", async () => {
			const res1 = await fetch(`${baseUrl}/listings`, {
				headers: { Cookie: sessionCookie },
				redirect: "manual"
			});
			assert.equal(res1.status, 200, "Should load listings page with active session");

			// Simulate refresh
			const res2 = await fetch(`${baseUrl}/user/bookings`, {
				headers: { Cookie: sessionCookie },
				redirect: "manual"
			});
			assert.equal(res2.status, 200, "Should still have access after page navigation/refresh");
		});

		// Subtest 6: Server restart simulation does not destroy MongoDB-backed session
		await t.test("Restarting Node server does not destroy MongoDB-backed session", async () => {
			// Stop current HTTP server
			await new Promise((resolve) => server.close(resolve));

			// Spin up a new HTTP server instance with the same express app
			const server2 = app.listen(0);
			const port2 = server2.address().port;
			const baseUrl2 = `http://127.0.0.1:${port2}`;

			try {
				const res = await fetch(`${baseUrl2}/user/bookings`, {
					headers: { Cookie: sessionCookie },
					redirect: "manual"
				});
				assert.equal(
					res.status,
					200,
					"Session should still be valid on new server instance because it's stored in MongoDB Atlas"
				);
			} finally {
				await new Promise((resolve) => server2.close(resolve));
			}
		});

		// Subtest 7: Logout destroys the session / invalidates access
		await t.test("Logout logs user out and revokes access to protected routes", async () => {
			const restartServer = app.listen(0);
			const restartPort = restartServer.address().port;
			const restartBaseUrl = `http://127.0.0.1:${restartPort}`;

			try {
				const logoutRes = await fetch(`${restartBaseUrl}/user/logout`, {
					method: "POST",
					headers: { Cookie: sessionCookie },
					redirect: "manual"
				});
				assert.equal(logoutRes.status, 302, "Logout should redirect to /listings");

				// Check that user cannot access protected route anymore
				const checkRes = await fetch(`${restartBaseUrl}/user/bookings`, {
					headers: { Cookie: sessionCookie },
					redirect: "manual"
				});
				assert.equal(
					checkRes.status,
					302,
					"Should redirect to login because user is logged out"
				);
				assert.match(
					checkRes.headers.get("location") || "",
					/\/user\/login/,
					"Should redirect to /user/login"
				);
			} finally {
				await new Promise((resolve) => restartServer.close(resolve));
			}
		});
	} finally {
		// Clean up test artifacts
		try {
			if (user && user._id) {
				await User.deleteOne({ _id: user._id });
			}
			if (extractedSessionId) {
				await mongoose.connection.collection("sessions").deleteOne({ _id: extractedSessionId });
			}
		} catch (e) {
			console.warn("Cleanup warning:", e.message);
		}

		await mongoose.disconnect();
	}
});
