(function (global) {
    const normalizeTaxApplicable = (value) => value === true || value === "true";

    const getDisplayPrice = (listing, includeTax = false) => {
        if (listing.price == null || !Number.isFinite(Number(listing.price))) return null;

        const price = Number(listing.price);
        const taxRate = Number(listing.taxRate) || 0;
        return includeTax && normalizeTaxApplicable(listing.taxApplicable)
            ? price * (1 + taxRate / 100)
            : price;
    };

    const formatPrice = (price) => price == null
        ? "Price unavailable"
        : `₹ ${Number(price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

    const filterListings = (listings, {
        query = "",
        category = "",
        minPrice = "",
        maxPrice = "",
        includeTax = false
    } = {}) => {
        const normalizedQuery = String(query).trim().toLocaleLowerCase();
        const normalizedCategory = String(category).trim();
        const minimum = minPrice === "" || minPrice == null ? null : Number(minPrice);
        const maximum = maxPrice === "" || maxPrice == null ? null : Number(maxPrice);

        return listings.filter((listing) => {
            if (normalizedCategory && (listing.category || "Other") !== normalizedCategory) return false;

            const price = getDisplayPrice(listing, includeTax);
            if (minimum != null && (!Number.isFinite(minimum) || price == null || price < minimum)) return false;
            if (maximum != null && (!Number.isFinite(maximum) || price == null || price > maximum)) return false;
            if (!normalizedQuery) return true;

            const searchableText = [listing.title, listing.description, listing.location, listing.country]
                .filter(Boolean)
                .join(" ")
                .toLocaleLowerCase();

            return searchableText.includes(normalizedQuery);
        });
    };

    const filters = { filterListings, normalizeTaxApplicable, getDisplayPrice, formatPrice };

    if (typeof module !== "undefined" && module.exports) module.exports = filters;
    if (global) global.SaraiListingFilters = filters;
})(typeof window === "undefined" ? globalThis : window);