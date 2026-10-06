const app = require("./classroom/router/server.js");

const PORT = process.env.PORT || 8080;
if (require.main === module) {
	app.listen(PORT, () => console.log(`server is listening to the port ${PORT}`));
}

module.exports = app;

