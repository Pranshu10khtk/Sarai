export const DEFAULT_CATEGORIES = [
  "Hotel",
  "House",
  "Apartment",
  "Cabin",
  "Guesthouse",
  "Other"
];

export const CATEGORY_OPTIONS = [
  { value: "", label: "All", icon: "fa-solid fa-globe" },
  { value: "Hotel", label: "Hotels", icon: "fa-solid fa-hotel" },
  { value: "House", label: "Houses", icon: "fa-solid fa-house" },
  { value: "Apartment", label: "Apartments", icon: "fa-solid fa-building" },
  { value: "Cabin", label: "Cabins", icon: "fa-solid fa-tree" },
  { value: "Guesthouse", label: "Guesthouses", icon: "fa-solid fa-bed" },
  { value: "Other", label: "Other", icon: "fa-solid fa-ellipsis" }
];

export const calculateNights = (checkIn, checkOut) => {
  if (!checkIn || !checkOut) return 0;
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((new Date(checkOut) - new Date(checkIn)) / msPerDay);
};

export const calculateBookingTotal = (listing, checkIn, checkOut) => {
  const nights = calculateNights(checkIn, checkOut);
  if (nights <= 0 || listing?.price == null) return 0;
  const base = Number(listing.price) * nights;
  const tax = listing.taxApplicable ? base * ((Number(listing.taxRate) || 0) / 100) : 0;
  return Math.round((base + tax) * 100) / 100;
};
