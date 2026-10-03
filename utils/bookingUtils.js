const calculateNights = (checkIn, checkOut) => {
    const msPerDay = 1000 * 60 * 60 * 24;
    return Math.round((new Date(checkOut) - new Date(checkIn)) / msPerDay);
};

const calculateTotalPrice = (listing, checkIn, checkOut) => {
    const nights = calculateNights(checkIn, checkOut);
    const base = listing.price * nights;
    const tax = listing.taxApplicable ? base * (listing.taxRate / 100) : 0;
    return Math.round((base + tax) * 100) / 100;
};

const hasDateOverlap = (startA, endA, startB, endB) => {
    return new Date(startA) < new Date(endB) && new Date(endA) > new Date(startB);
};

const validateBookingDates = (checkIn, checkOut) => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (!checkIn || isNaN(new Date(checkIn))) {
        return "Check-in date is required.";
    }
    if (!checkOut || isNaN(new Date(checkOut))) {
        return "Check-out date is required.";
    }

    const inDate = new Date(checkIn);
    const outDate = new Date(checkOut);

    if (inDate < today) {
        return "Check-in date cannot be in the past.";
    }
    if (outDate <= inDate) {
        return "Check-out date must be after check-in date.";
    }

    return null;
};

const normalizeTaxApplicable = (value) => value === true || value === "true";

module.exports = {
    calculateNights,
    calculateTotalPrice,
    hasDateOverlap,
    validateBookingDates,
    normalizeTaxApplicable
};
