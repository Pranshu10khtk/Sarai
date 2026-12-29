const API_BASE = import.meta.env.VITE_API_BASE_URL || "";

export class ApiError extends Error {
  constructor(message, statusCode, data = null) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.data = data;
  }
}

async function request(path, options = {}) {
  const { body, headers = {}, ...rest } = options;
  const isFormData = typeof FormData !== "undefined" && body instanceof FormData;

  const fetchOptions = {
    credentials: "include",
    ...rest,
    headers: {
      Accept: "application/json",
      ...(isFormData || body == null ? {} : { "Content-Type": "application/json" }),
      ...headers
    }
  };

  if (body != null) {
    fetchOptions.body = isFormData ? body : JSON.stringify(body);
  }

  const response = await fetch(`${API_BASE}${path}`, fetchOptions);
  const contentType = response.headers.get("content-type") || "";
  const data = contentType.includes("application/json")
    ? await response.json().catch(() => null)
    : null;

  if (!response.ok) {
    const message = data?.message || `Request failed (${response.status})`;
    throw new ApiError(message, response.status, data);
  }

  return data;
}

export const api = {
  getConfig: () => request("/api/config"),

  // Auth
  me: () => request("/api/auth/me"),
  login: (credentials) => request("/api/auth/login", { method: "POST", body: credentials }),
  signup: (payload) => request("/api/auth/signup", { method: "POST", body: payload }),
  logout: () => request("/api/auth/logout", { method: "POST" }),

  // Listings
  getListings: (params = {}) => {
    const query = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== "" && value != null && value !== false) {
        query.set(key, String(value));
      }
    });
    const qs = query.toString();
    return request(`/api/listings${qs ? `?${qs}` : ""}`);
  },
  getListing: (id) => request(`/api/listings/${encodeURIComponent(id)}`),
  createListing: (formDataOrJson) => request("/api/listings", { method: "POST", body: formDataOrJson }),
  updateListing: (id, formDataOrJson) => request(`/api/listings/${encodeURIComponent(id)}`, { method: "PUT", body: formDataOrJson }),
  deleteListing: (id) => request(`/api/listings/${encodeURIComponent(id)}`, { method: "DELETE" }),

  // Reviews
  createReview: (listingId, review) => request(`/api/listings/${encodeURIComponent(listingId)}/reviews`, { method: "POST", body: { review } }),
  deleteReview: (listingId, reviewId) => request(`/api/listings/${encodeURIComponent(listingId)}/reviews/${encodeURIComponent(reviewId)}`, { method: "DELETE" }),

  // Bookings
  getBookings: () => request("/api/bookings"),
  createBooking: (listingId, booking) => request(`/api/listings/${encodeURIComponent(listingId)}/bookings`, { method: "POST", body: { booking } }),
  cancelBooking: (bookingId) => request(`/api/bookings/${encodeURIComponent(bookingId)}`, { method: "DELETE" }),

  // Wishlist
  getWishlist: () => request("/api/wishlist"),
  toggleWishlist: (listingId) => request("/api/wishlist/toggle", { method: "POST", body: { listingId } }),

  // Dashboard
  getDashboard: () => request("/api/users/dashboard")
};
