const app = require("./classroom/router/server.js");

if (require.main === module) {
	app.listen(8080, () => console.log("server is listening to the port 8080"));
}

module.exports = app;

