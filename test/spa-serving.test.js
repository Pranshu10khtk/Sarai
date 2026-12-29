const assert = require("node:assert/strict");
const test = require("node:test");
const fs = require("node:fs");
const path = require("node:path");
const mongoose = require("mongoose");
const app = require("../classroom/router/server.js");

test("React SPA Serving & Instant Rollback Suite", async (suite) => {
	await mongoose.connection.asPromise();
	const clientIndex = path.join(__dirname, "..", "client", "dist", "index.html");
	assert.ok(fs.existsSync(clientIndex), "client/dist/index.html must exist (run `npm run build`)");

	const server = app.listen(0);
	const port = server.address().port;
	const baseUrl = `http://127.0.0.1:${port}`;
	const originalServeReact = process.env.SERVE_REACT;

	try {
		await suite.test("Serves React SPA shell on public routes when SERVE_REACT is enabled", async () => {
			delete process.env.SERVE_REACT;
			for (const route of ["/", "/listings", "/about", "/user/login", "/user/signup"]) {
				const res = await fetch(`${baseUrl}${route}`);
				assert.equal(res.status, 200, `Expected 200 for ${route}`);
				const html = await res.text();
				assert.match(html, /<div id="root"><\/div>/, `${route} should serve React root container`);
			}
		});

		await suite.test("Serves built JS/CSS assets from client/dist/assets", async () => {
			const html = await (await fetch(`${baseUrl}/`)).text();
			const scriptMatch = html.match(/src="(\/assets\/[^"]+\.js)"/);
			assert.ok(scriptMatch, "React index.html must reference built JS bundle");
			const assetRes = await fetch(`${baseUrl}${scriptMatch[1]}`);
			assert.equal(assetRes.status, 200);
			assert.match(assetRes.headers.get("content-type") || "", /javascript/);
		});

		await suite.test("API routes are never intercepted by React SPA fallback", async () => {
			const res = await fetch(`${baseUrl}/api/config`);
			assert.equal(res.status, 200);
			assert.match(res.headers.get("content-type") || "", /application\/json/);

			const missingRes = await fetch(`${baseUrl}/api/unknown-endpoint`);
			assert.equal(missingRes.status, 404);
			assert.match(missingRes.headers.get("content-type") || "", /application\/json/);
		});

		await suite.test("Rollback switch SERVE_REACT=false restores legacy EJS rendering immediately", async () => {
			process.env.SERVE_REACT = "false";
			const res = await fetch(`${baseUrl}/`);
			assert.equal(res.status, 200);
			const html = await res.text();
			assert.match(html, /Your Next Stay, Made Simple\./);
			assert.ok(!html.includes('<div id="root"></div>'), "Rollback mode must serve EJS, not React shell");
		});
	} finally {
		if (originalServeReact === undefined) delete process.env.SERVE_REACT;
		else process.env.SERVE_REACT = originalServeReact;
		await new Promise((resolve) => server.close(resolve));
		await mongoose.disconnect();
	}
});
