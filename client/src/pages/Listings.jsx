import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import MainLayout from "../layouts/MainLayout.jsx";
import ListingCard from "../components/ListingCard.jsx";
import Loader from "../components/Loader.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useConfig } from "../context/ConfigContext.jsx";
import { useFlash } from "../context/FlashContext.jsx";
import { api } from "../services/api.js";
import { CATEGORY_OPTIONS } from "../utils/bookingUtils.js";
import { filterListings } from "../utils/listingFilters.js";

const STORAGE_KEY = "sarai-favorites";

export default function Listings() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { user } = useAuth();
  const { listingCategories } = useConfig();
  const { showError } = useFlash();

  const [listings, setListings] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [category, setCategory] = useState(searchParams.get("category") || "");
  const [minPrice, setMinPrice] = useState(searchParams.get("minPrice") || "");
  const [maxPrice, setMaxPrice] = useState(searchParams.get("maxPrice") || "");
  const [includeTax, setIncludeTax] = useState(searchParams.get("includeTax") === "1");
  const [filtersOpen, setFiltersOpen] = useState(searchParams.get("filters") === "open");

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError("");
    api.getListings()
      .then((data) => {
        if (!active) return;
        setListings(data.listings || []);
        if (user) {
          setWishlist(data.wishlist || []);
        } else {
          try {
            const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
            setWishlist(Array.isArray(saved) ? saved : []);
          } catch {
            setWishlist([]);
          }
        }
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err.message || "Unable to load stays right now.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [user]);

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
    const paramCat = searchParams.get("category") || "";
    if (paramCat) setCategory(paramCat);
    if (searchParams.get("filters") === "open") setFiltersOpen(true);
  }, [searchParams]);

  const priceInvalid = minPrice !== "" && maxPrice !== "" && Number(minPrice) > Number(maxPrice);

  const filtered = useMemo(() => {
    if (priceInvalid) return listings;
    return filterListings(listings, { query, category, minPrice, maxPrice, includeTax });
  }, [listings, query, category, minPrice, maxPrice, includeTax, priceInvalid]);

  const hasFilters = Boolean(query || category || minPrice || maxPrice || includeTax);

  const clearAll = () => {
    setQuery("");
    setCategory("");
    setMinPrice("");
    setMaxPrice("");
    setIncludeTax(false);
    setSearchParams({}, { replace: true });
  };

  const handleToggleSave = async (listingId) => {
    const currentlySaved = wishlist.includes(listingId);
    const optimistic = currentlySaved
      ? wishlist.filter((id) => id !== listingId)
      : [...wishlist, listingId];
    setWishlist(optimistic);

    if (user) {
      try {
        const data = await api.toggleWishlist(listingId);
        setWishlist((prev) => {
          const exists = prev.includes(listingId);
          if (data.inWishlist && !exists) return [...prev, listingId];
          if (!data.inWishlist && exists) return prev.filter((id) => id !== listingId);
          return prev;
        });
      } catch (err) {
        setWishlist(wishlist);
        showError(err.message || "Could not update wishlist.");
      }
    } else {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(optimistic));
      } catch {
        // localStorage unavailable
      }
    }
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    const next = new URLSearchParams(searchParams);
    if (query.trim()) next.set("q", query.trim());
    else next.delete("q");
    setSearchParams(next, { replace: true });
  };

  return (
    <MainLayout title="Sarai — Explore Stays">
      <main className="listings-index-page">
        <nav className="home-category-nav" aria-label="Browse by category">
          <div className="home-category-scroll">
            {CATEGORY_OPTIONS.map((cat) => {
              const isActive = category === cat.value;
              return (
                <button
                  key={cat.label}
                  className={`home-category-btn ${isActive ? "is-active" : ""}`}
                  type="button"
                  aria-pressed={isActive}
                  onClick={() => setCategory(cat.value)}
                >
                  <i className={cat.icon} aria-hidden="true" />
                  <span>{cat.label}</span>
                </button>
              );
            })}
          </div>
        </nav>

        <section className="home-filter-bar" aria-label="Filter stays">
          <form className="home-search" role="search" onSubmit={handleSearchSubmit} autoComplete="off">
            <i className="fa-solid fa-magnifying-glass" aria-hidden="true" />
            <label className="visually-hidden" htmlFor="listings-search-input">
              Search stays by name, description, or location
            </label>
            <input
              id="listings-search-input"
              type="search"
              placeholder="Search stays by name or location"
              autoComplete="off"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <button className="home-search-submit" type="submit" aria-label="Search stays">
              <i className="fa-solid fa-arrow-right" aria-hidden="true" />
            </button>
          </form>

          <div className="home-filter-toolbar">
            <details
              className="home-filter-details"
              id="listings-filters"
              open={filtersOpen}
              onToggle={(e) => setFiltersOpen(e.currentTarget.open)}
            >
              <summary>
                <i className="fa-solid fa-sliders" aria-hidden="true" />
                <span>Filters</span>
              </summary>
              <div className="home-filter-controls">
                <label className="home-category-filter" htmlFor="listings-category">
                  <span>Stay type</span>
                  <select id="listings-category" value={category} onChange={(e) => setCategory(e.target.value)}>
                    <option value="">All types</option>
                    {listingCategories.map((cat) => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </label>
                <fieldset className="home-price-filter">
                  <legend>Nightly price (&#8377;)</legend>
                  <label htmlFor="listings-price-min">
                    <span>Min</span>
                    <input
                      id="listings-price-min"
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={minPrice}
                      onChange={(e) => setMinPrice(e.target.value)}
                    />
                  </label>
                  <label htmlFor="listings-price-max">
                    <span>Max</span>
                    <input
                      id="listings-price-max"
                      type="number"
                      min="0"
                      inputMode="numeric"
                      value={maxPrice}
                      onChange={(e) => setMaxPrice(e.target.value)}
                    />
                  </label>
                  {priceInvalid && (
                    <p className="home-price-error" role="alert">
                      Min price must be less than or equal to max price.
                    </p>
                  )}
                </fieldset>
                <div className="home-tax-filter-wrap">
                  <label className="home-tax-filter" htmlFor="listings-include-tax">
                    <input
                      id="listings-include-tax"
                      type="checkbox"
                      role="switch"
                      aria-checked={includeTax}
                      aria-describedby="listings-tax-help"
                      checked={includeTax}
                      onChange={(e) => setIncludeTax(e.target.checked)}
                    />
                    <span className="home-tax-switch" aria-hidden="true"><span /></span>
                    <span>{includeTax ? "Tax included" : "Tax excluded"}</span>
                  </label>
                  <small id="listings-tax-help">Include each stay&apos;s tax rate when applicable.</small>
                </div>
              </div>
            </details>
            <button className="home-clear-filters" type="button" disabled={!hasFilters} onClick={clearAll}>
              <i className="fa-solid fa-arrow-rotate-left" aria-hidden="true" />
              <span>Clear all</span>
            </button>
            <p className="home-result-count" role="status" aria-live="polite">
              <strong>{filtered.length}</strong>{" "}
              <span>{filtered.length === 1 ? "stay" : "stays"}</span>
            </p>
          </div>
        </section>

        <section className="popular-stays-section">
          <div className="popular-stays-header">
            <div>
              <h2>All Stays</h2>
              <p>Explore all available stays</p>
            </div>
          </div>

          {loading ? (
            <Loader label="Loading stays..." />
          ) : loadError ? (
            <div className="alert alert-danger" role="alert">{loadError}</div>
          ) : filtered.length > 0 ? (
            <div className="popular-stays-grid">
              {filtered.map((listing) => (
                <ListingCard
                  key={listing._id}
                  listing={listing}
                  isSaved={wishlist.includes(listing._id)}
                  onToggleSave={handleToggleSave}
                  includeTax={includeTax}
                />
              ))}
            </div>
          ) : (
            <div className="home-empty-state" role="status">
              <i className="fa-regular fa-face-frown" aria-hidden="true" />
              <p>No stays match these filters.</p>
              <button className="home-empty-clear-btn" type="button" onClick={clearAll}>
                <span>Clear all</span>
              </button>
            </div>
          )}
        </section>
      </main>
    </MainLayout>
  );
}
