const assert = require("node:assert/strict");
const test = require("node:test");
const escapeMongoCredentialAtSigns = require("../utils/escapeMongoUri.js");

test("encodes raw @ characters in MongoDB credentials", () => {
	const uri = "mongodb+srv://user:p@ss@cluster.example.net/db?retryWrites=true";

	assert.equal(
		escapeMongoCredentialAtSigns(uri),
		"mongodb+srv://user:p%40ss@cluster.example.net/db?retryWrites=true"
	);
});

test("leaves valid MongoDB URIs unchanged", () => {
	const uri = "mongodb+srv://user:p%40ss@cluster.example.net/db";

	assert.equal(escapeMongoCredentialAtSigns(uri), uri);
});

test("encodes raw @ characters in usernames and passwords", () => {
	const uri = "mongodb+srv://user@name:p@ss@cluster.example.net/db?retryWrites=true&w=majority";

	assert.equal(
		escapeMongoCredentialAtSigns(uri),
		"mongodb+srv://user%40name:p%40ss@cluster.example.net/db?retryWrites=true&w=majority"
	);
});

test("leaves missing URI values unchanged", () => {
	assert.equal(escapeMongoCredentialAtSigns(undefined), undefined);
});