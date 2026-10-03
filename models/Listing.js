const mongoose = require("mongoose");
const Schema = mongoose.Schema;
const { LISTING_CATEGORIES } = require("../utils/listingOptions.js");

const listingSchema = new Schema({
    title: {
        type: String,
        required: true,
    },

    description: String,

    taxApplicable: {
        type: Boolean,
        default: false
    },
    taxRate: {
        type: Number,
        min: 0,
        max: 100,
        default: 0
    },
    category: {
        type: String,
        enum: LISTING_CATEGORIES,
        default: "Other"
    },

    image: {
        filename: {
            type: String,
            default: "listingimage"
        },
        url: {
            type: String,
            default: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b"
        }
    },
    images: {
        type: [{
            filename: String,
            url: { type: String, required: true }
        }],
        default: []
    },

        price: {
            type: Number,
            required: true,
            min: 0,
        },
    location: String,
    country: String,
    owner: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true
    },
    reviews: [{
        type: Schema.Types.ObjectId,
        ref: "Review"
    }]
});

const listing = mongoose.model("listing", listingSchema);

module.exports = listing;