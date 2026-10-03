module.exports = function escapeMongoCredentialAtSigns(uri) {
	if (typeof uri !== "string" || uri.length === 0) return uri;

	const scheme = uri.match(/^(mongodb(?:\+srv)?:\/\/)/i);
	if (!scheme) return uri;

	const schemeLength = scheme[0].length;
	const remainder = uri.slice(schemeLength);
	const authorityEnd = remainder.search(/[/?#]/);
	const authority = authorityEnd === -1
		? remainder
		: remainder.slice(0, authorityEnd);
	const hostSeparator = authority.lastIndexOf("@");

	if (hostSeparator < 0) return uri;

	const credentials = authority.slice(0, hostSeparator);
	if (!credentials.includes("@")) return uri;

	const host = authority.slice(hostSeparator + 1);
	const escapedCredentials = credentials.replace(/@/g, "%40");
	const suffix = authorityEnd === -1 ? "" : remainder.slice(authorityEnd);

	return scheme[0] + escapedCredentials + "@" + host + suffix;
};