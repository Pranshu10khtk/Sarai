(() => {
    const mapContainer = document.getElementById("home-map");

    const listingFilters = window.SaraiListingFilters;
    const searchInput = document.getElementById("home-search-input");
    const searchForm = document.querySelector("[data-search-form]");
    const suggestionsList = document.getElementById("home-search-suggestions");
    const categorySelect = document.getElementById("home-category");
    const minPriceInput = document.getElementById("home-price-min");
    const maxPriceInput = document.getElementById("home-price-max");
    const taxToggle = document.getElementById("home-include-tax");
    const taxToggleLabel = document.querySelector("[data-tax-toggle-label]");
    const clearButton = document.querySelector("[data-clear-filters]");
    const countElement = document.querySelector("[data-listing-count]");
    const countLabel = document.querySelector("[data-listing-count-label]");
    const emptyState = document.querySelector("[data-empty-state]");
    const mapStatus = document.querySelector("[data-map-status]");
    const cards = [...document.querySelectorAll("[data-listing-card]")];

    let listings = [];
    try {
        listings = JSON.parse(document.querySelector(".home-page")?.dataset.listings || "[]");
    } catch {
        if (mapStatus) {
            mapStatus.textContent = "Stay details could not be loaded for the map.";
            mapStatus.hidden = false;
        }
    }

    const listingsById = new Map(listings.map((listing) => [listing.id, listing]));
    let suggestions = [];
    let activeSuggestionIndex = -1;
    let searchHistoryTimer;

    const restoreUrlState = () => {
        const params = new URLSearchParams(window.location.search);
        if (searchInput) searchInput.value = params.get("q") || "";
        if (categorySelect) categorySelect.value = params.get("category") || "";
        if (minPriceInput) minPriceInput.value = params.get("minPrice") || "";
        if (maxPriceInput) maxPriceInput.value = params.get("maxPrice") || "";
        if (taxToggle) taxToggle.checked = params.get("includeTax") === "1";
    };

    const updateUrl = (method = "replace") => {
        const params = new URLSearchParams();
        if (searchInput?.value.trim()) params.set("q", searchInput.value.trim());
        if (categorySelect?.value) params.set("category", categorySelect.value);
        if (minPriceInput?.value) params.set("minPrice", minPriceInput.value);
        if (maxPriceInput?.value) params.set("maxPrice", maxPriceInput.value);
        if (taxToggle?.checked) params.set("includeTax", "1");

        const query = params.toString();
        const nextUrl = `${window.location.pathname}${query ? `?${query}` : ""}${window.location.hash}`;
        const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
        if (nextUrl === currentUrl) return;
        window.history[`${method}State`]({}, "", nextUrl);
    };

    restoreUrlState();

    const setMapMessage = (message) => {
        if (!mapStatus) return;
        mapStatus.textContent = message;
        mapStatus.hidden = !message;
    };

    const markerById = new Map();
    let matchingIds = new Set(listings.map((listing) => listing.id));
    let map;
    let mapReady = false;
    let geocodingComplete = false;

    const syncMarkersAndBounds = () => {
        const matchingLocations = [];

        markerById.forEach(({ marker, coordinates }, id) => {
            const isVisible = matchingIds.has(id);
            marker.getElement().style.display = isVisible ? "" : "none";
            if (isVisible) matchingLocations.push(coordinates);
        });

        if (!map || !mapReady || !geocodingComplete || !matchingLocations.length) return;

        if (matchingLocations.length === 1) {
            map.flyTo({ center: matchingLocations[0], zoom: 12, duration: 500 });
            return;
        }

        const bounds = new mapboxgl.LngLatBounds();
        matchingLocations.forEach((coordinates) => bounds.extend(coordinates));
        map.fitBounds(bounds, {
            padding: { top: 56, right: 56, bottom: 56, left: 56 },
            maxZoom: 12,
            duration: 550
        });
    };

    const getCurrentFilters = () => ({
        query: searchInput?.value || "",
        category: categorySelect?.value || "",
        minPrice: minPriceInput?.value || "",
        maxPrice: maxPriceInput?.value || "",
        includeTax: Boolean(taxToggle?.checked)
    });

    const updateMarkerPrice = (listing, markerData, includeTax) => {
        if (!listing || !markerData) return;
        const displayPrice = listingFilters.getDisplayPrice(listing, includeTax);
        const formattedPrice = listingFilters.formatPrice(displayPrice);
        markerData.priceLabel.textContent = displayPrice == null ? "Stay" : formattedPrice;
        markerData.markerElement.setAttribute("aria-label", `${listing.title}, ${formattedPrice} per night`);
        markerData.popupPrice.textContent = formattedPrice;
        markerData.popupTax.textContent = includeTax
            ? listing.taxApplicable ? `Tax included at ${Number(listing.taxRate) || 0}%` : "No tax added"
            : listing.taxApplicable ? `Tax rate ${Number(listing.taxRate) || 0}%` : "Tax does not apply";
    };

    const renderPrices = () => {
        const includeTax = Boolean(taxToggle?.checked);
        if (taxToggle) taxToggle.setAttribute("aria-checked", String(includeTax));
        if (taxToggleLabel) taxToggleLabel.textContent = includeTax ? "Tax included" : "Tax excluded";

        cards.forEach((card) => {
            const listing = listingsById.get(card.dataset.listingId);
            if (!listing) return;

            const displayPrice = listingFilters.getDisplayPrice(listing, includeTax);
            const priceElement = card.querySelector("[data-display-price]");
            const note = card.querySelector("[data-tax-price-note]");
            if (priceElement) priceElement.textContent = listingFilters.formatPrice(displayPrice);
            if (note) {
                note.hidden = !includeTax;
                note.textContent = listing.taxApplicable
                    ? `Includes ${Number(listing.taxRate) || 0}% tax`
                    : "No tax added";
            }
        });

        markerById.forEach((markerData, id) => updateMarkerPrice(listingsById.get(id), markerData, includeTax));
    };

    const applyFilters = () => {
        const filteredListings = listingFilters.filterListings(listings, getCurrentFilters());
        matchingIds = new Set(filteredListings.map((listing) => listing.id));

        cards.forEach((card) => {
            card.hidden = !matchingIds.has(card.dataset.listingId);
        });

        if (countElement) countElement.textContent = String(filteredListings.length);
        if (countLabel) countLabel.textContent = filteredListings.length === 1 ? "stay" : "stays";
        if (emptyState) emptyState.hidden = filteredListings.length > 0;
        if (clearButton) {
            clearButton.disabled = !searchInput?.value.trim()
                && !categorySelect?.value
                && !minPriceInput?.value
                && !maxPriceInput?.value
                && !taxToggle?.checked;
        }
        renderPrices();

        if (!map) return;

        if (!geocodingComplete) {
            setMapMessage("Finding stay locations...");
        } else {
            const locatedMatches = filteredListings.filter((listing) => markerById.has(listing.id));
            if (!filteredListings.length) setMapMessage("No map markers match these filters.");
            else if (!locatedMatches.length) setMapMessage("No locations are available for the selected stays.");
            else setMapMessage("");
        }

        syncMarkersAndBounds();
    };

    const closeSuggestions = () => {
        if (suggestionsList) suggestionsList.hidden = true;
        if (searchInput) {
            searchInput.setAttribute("aria-expanded", "false");
            searchInput.removeAttribute("aria-activedescendant");
        }
        activeSuggestionIndex = -1;
    };

    const setActiveSuggestion = (index) => {
        const options = [...(suggestionsList?.querySelectorAll('[role="option"][data-suggestion-index]') || [])];
        if (!options.length) return;
        activeSuggestionIndex = (index + options.length) % options.length;
        options.forEach((option, optionIndex) => {
            option.setAttribute("aria-selected", String(optionIndex === activeSuggestionIndex));
        });
        const activeOption = options[activeSuggestionIndex];
        searchInput?.setAttribute("aria-activedescendant", activeOption.id);
        activeOption.scrollIntoView?.({ block: "nearest" });
    };

    const renderSuggestions = () => {
        const query = searchInput?.value.trim() || "";
        if (!suggestionsList || !searchInput || !query) {
            closeSuggestions();
            return;
        }

        suggestions = listingFilters.filterListings(listings, {
            ...getCurrentFilters(),
            query
        }).slice(0, 6);
        suggestionsList.replaceChildren();
        activeSuggestionIndex = -1;

        if (!suggestions.length) {
            const emptyOption = document.createElement("li");
            emptyOption.id = "home-search-no-suggestions";
            emptyOption.setAttribute("role", "option");
            emptyOption.setAttribute("aria-disabled", "true");
            emptyOption.textContent = "No matching stays";
            suggestionsList.append(emptyOption);
        } else {
            suggestions.forEach((listing, index) => {
                const option = document.createElement("li");
                option.id = `home-search-suggestion-${index}`;
                option.className = "home-search-suggestion";
                option.setAttribute("role", "option");
                option.setAttribute("aria-selected", "false");
                option.dataset.suggestionIndex = String(index);

                const title = document.createElement("strong");
                title.textContent = listing.title;
                const location = document.createElement("span");
                location.textContent = [listing.location, listing.country].filter(Boolean).join(", ");
                option.append(title, location);
                suggestionsList.append(option);
            });
        }

        suggestionsList.hidden = false;
        searchInput.setAttribute("aria-expanded", "true");
    };

    const chooseSuggestion = (index) => {
        const listing = suggestions[index];
        if (!listing || !searchInput) return;
        window.clearTimeout(searchHistoryTimer);
        searchInput.value = listing.title;
        closeSuggestions();
        applyFilters();
        updateUrl("push");
    };

    searchInput?.addEventListener("input", () => {
        applyFilters();
        renderSuggestions();
        window.clearTimeout(searchHistoryTimer);
        searchHistoryTimer = window.setTimeout(() => updateUrl("push"), 300);
    });
    searchInput?.addEventListener("keydown", (event) => {
        if (event.key === "ArrowDown" && suggestionsList && !suggestionsList.hidden) {
            event.preventDefault();
            setActiveSuggestion(activeSuggestionIndex + 1);
        } else if (event.key === "ArrowUp" && suggestionsList && !suggestionsList.hidden) {
            event.preventDefault();
            setActiveSuggestion(activeSuggestionIndex < 0 ? suggestions.length - 1 : activeSuggestionIndex - 1);
        } else if (event.key === "Enter" && activeSuggestionIndex >= 0) {
            event.preventDefault();
            chooseSuggestion(activeSuggestionIndex);
        } else if (event.key === "Escape") {
            closeSuggestions();
        }
    });
    searchInput?.addEventListener("blur", () => {
        window.setTimeout(closeSuggestions, 120);
    });
    searchForm?.addEventListener("submit", (event) => {
        event.preventDefault();
        window.clearTimeout(searchHistoryTimer);
        closeSuggestions();
        applyFilters();
        updateUrl("push");
    });
    suggestionsList?.addEventListener("pointerdown", (event) => {
        if (event.target.closest("[data-suggestion-index]")) event.preventDefault();
    });
    suggestionsList?.addEventListener("click", (event) => {
        const option = event.target.closest("[data-suggestion-index]");
        if (option) chooseSuggestion(Number(option.dataset.suggestionIndex));
    });
    categorySelect?.addEventListener("change", () => {
        applyFilters();
        renderSuggestions();
        updateUrl("push");
    });
    [minPriceInput, maxPriceInput].forEach((input) => {
        input?.addEventListener("input", () => {
            applyFilters();
            renderSuggestions();
            updateUrl("replace");
        });
        input?.addEventListener("change", () => updateUrl("push"));
    });
    taxToggle?.addEventListener("change", () => {
        applyFilters();
        renderSuggestions();
        updateUrl("push");
    });
    clearButton?.addEventListener("click", () => {
        if (searchInput) searchInput.value = "";
        if (categorySelect) categorySelect.value = "";
        if (minPriceInput) minPriceInput.value = "";
        if (maxPriceInput) maxPriceInput.value = "";
        if (taxToggle) taxToggle.checked = false;
        window.clearTimeout(searchHistoryTimer);
        closeSuggestions();
        applyFilters();
        updateUrl("push");
        searchInput?.focus();
    });
    window.addEventListener("popstate", () => {
        window.clearTimeout(searchHistoryTimer);
        restoreUrlState();
        closeSuggestions();
        applyFilters();
    });

    applyFilters();

    if (!mapContainer) return;

    const mapToken = mapContainer.dataset.mapToken || "";
    if (!mapToken || !window.mapboxgl) {
        setMapMessage("The map is unavailable right now. You can still search all stays in the list.");
        return;
    }

    mapboxgl.accessToken = mapToken;

    try {
        map = new mapboxgl.Map({
            container: mapContainer,
            style: "mapbox://styles/mapbox/light-v11",
            center: [78.9629, 20.5937],
            zoom: 3.5,
            cooperativeGestures: false,
            scrollZoom: false
        });
        map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");
    } catch {
        setMapMessage("The map could not be started. You can still search all stays in the list.");
        return;
    }

    const mapViewport = window.matchMedia("(max-width: 850px)");
    const usesTouchPageScroll = () => mapViewport.matches && navigator.maxTouchPoints > 0;
    const syncMapDragPan = (touchCount = 0) => {
        if (usesTouchPageScroll() && touchCount < 2) map.dragPan.disable();
        else map.dragPan.enable();
    };
    const syncTouchDragPan = (event) => syncMapDragPan(event.touches.length);
    const touchEvents = ["touchstart", "touchend", "touchcancel"];
    touchEvents.forEach((eventName) => mapContainer.addEventListener(eventName, syncTouchDragPan, true));
    syncMapDragPan();
    mapViewport.addEventListener("change", syncMapDragPan);
    window.addEventListener("pagehide", () => {
        mapViewport.removeEventListener("change", syncMapDragPan);
        touchEvents.forEach((eventName) => mapContainer.removeEventListener(eventName, syncTouchDragPan, true));
    }, { once: true });

    map.once("load", () => {
        mapReady = true;
        applyFilters();
    });

    const locationCache = new Map();
    const getCoordinates = (listing) => {
        const query = [listing.location, listing.country].filter(Boolean).join(", ");
        if (!query) return Promise.resolve(null);
        if (locationCache.has(query)) return locationCache.get(query);

        const request = (async () => {
            const endpoint = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(query)}.json?access_token=${encodeURIComponent(mapToken)}&limit=1&proximity=78.9629,20.5937`;
            try {
                const response = await fetch(endpoint);
                if (!response.ok) return null;
                const result = await response.json();
                const coordinates = result.features?.[0]?.center;
                return Array.isArray(coordinates)
                    && coordinates.length === 2
                    && coordinates.every(Number.isFinite)
                    ? coordinates
                    : null;
            } catch {
                return null;
            }
        })();

        locationCache.set(query, request);
        return request;
    };

    const createPopup = (listing) => {
        const content = document.createElement("article");
        content.className = "hotel-map-popup";

        const kicker = document.createElement("p");
        kicker.className = "hotel-map-popup-kicker";
        kicker.textContent = [listing.location, listing.country].filter(Boolean).join(", ") || "Stay location";

        const title = document.createElement("h3");
        title.textContent = listing.title;

        const details = document.createElement("div");
        const price = document.createElement("strong");
        const tax = document.createElement("span");
        details.append(price, tax);

        const link = document.createElement("a");
        link.href = listing.url;
        link.textContent = "View stay";

        content.append(kicker, title, details, link);
        return {
            popup: new mapboxgl.Popup({ offset: 18, closeButton: false }).setDOMContent(content),
            price,
            tax
        };
    };

    const addMarker = (listing, coordinates) => {
        const markerElement = document.createElement("button");
        markerElement.className = "hotel-map-marker";
        markerElement.type = "button";

        const priceLabel = document.createElement("span");
        markerElement.append(priceLabel);

        const popup = createPopup(listing);
        const marker = new mapboxgl.Marker({ element: markerElement, anchor: "bottom" })
            .setLngLat(coordinates)
            .setPopup(popup.popup)
            .addTo(map);

        const markerData = {
            marker,
            coordinates,
            markerElement,
            priceLabel,
            popupPrice: popup.price,
            popupTax: popup.tax
        };
        markerById.set(listing.id, markerData);
        updateMarkerPrice(listing, markerData, Boolean(taxToggle?.checked));
        markerElement.style.display = matchingIds.has(listing.id) ? "" : "none";
    };

    const locateListings = async () => {
        let nextListingIndex = 0;
        const workerCount = Math.min(4, listings.length);

        const worker = async () => {
            while (nextListingIndex < listings.length) {
                const listing = listings[nextListingIndex++];
                const coordinates = await getCoordinates(listing);
                if (coordinates) addMarker(listing, coordinates);
                syncMarkersAndBounds();
            }
        };

        await Promise.all(Array.from({ length: workerCount }, worker));
        geocodingComplete = true;
        applyFilters();
    };

    locateListings();
})();