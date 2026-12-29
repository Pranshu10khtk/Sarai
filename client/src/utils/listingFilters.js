export const normalizeTaxApplicable = (value) => value === true || value === "true";

export const getDisplayPrice = (listing, includeTax = false) => {
  if (listing?.price == null || !Number.isFinite(Number(listing.price))) return null;
  const price = Number(listing.price);
  const taxRate = Number(listing.taxRate) || 0;
  return includeTax && normalizeTaxApplicable(listing.taxApplicable)
    ? price * (1 + taxRate / 100)
    : price;
};

export const formatPrice = (price) => (
  price == null
    ? "Price unavailable"
    : `₹ ${Number(price).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`
);

export const filterListings = (listings, {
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

export const getListingImageUrl = (listing, fallback = "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b") => (
  listing?.images?.[0]?.url || listing?.image?.url || fallback
);

export const getAverageRating = (reviews = []) => {
  if (!Array.isArray(reviews) || reviews.length === 0) return null;
  const total = reviews.reduce((sum, review) => sum + (Number(review?.rating) || 0), 0);
  return total / reviews.length;
};
