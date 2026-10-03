const mongoose = require("mongoose");
const dns = require("dns");
try {
	dns.setServers(["8.8.8.8", "1.1.1.1"]);
} catch (e) {
	// Fall back to default system DNS
}
const initdata = require("../data.js");
const Listing = require("../models/Listing.js");
const User = require("../models/user.js");
const escapeMongoCredentialAtSigns = require("../utils/escapeMongoUri.js");

require("dotenv").config();

const rawDbUrl = process.env.ATLASDB_URL || process.env.databaselink || "mongodb://127.0.0.1:27017/test";
const dbUrl = escapeMongoCredentialAtSigns(rawDbUrl);

async function main() {
    await mongoose.connect(dbUrl);
    console.log("connected to DB");
}

const initDB = async () => {
    // Find or create demo user
    let demoUser = await User.findOne({ username: "promythes" });
    if (!demoUser) {
        demoUser = new User({
            email: "my@gmail.com",
            username: "promythes"
        });
        await demoUser.save();
        console.log("Created demo user");
    }
    
    await Listing.deleteMany({});
    
    // Add owner to each listing
    const listingsWithOwner = initdata.data.map(listing => ({
        ...listing,
        owner: demoUser._id
    }));
    
    await Listing.insertMany(listingsWithOwner);
    console.log("data was initialized with", listingsWithOwner.length, "listings");
};

main()
    .then(() => {
        return initDB();
    })
    .then(() => {
        mongoose.connection.close();
    })
    .catch((err) => {
        console.log(err);
    });
    