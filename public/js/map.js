const mapContainer = document.getElementById("map");
const mapToken = mapContainer?.dataset.mapToken || "";
const mapLocation = mapContainer?.dataset.mapLocation || "";
const listingTitle = mapContainer?.dataset.listingTitle || "Your listing";
const listingPrice = mapContainer?.dataset.listingPrice || "Price unavailable";

if (!mapToken || !mapContainer) {
    console.warn("Mapbox token or map container is missing.");
} else {
    mapboxgl.accessToken = mapToken;

    const bhopalCenter = [77.4125, 23.2589];
    const nearbyStays = [
        { name: "Sarai Lakeview Retreat", area: "Upper Lake", price: "₹3,200", rating: "4.9", coordinates: [77.3478, 23.2446] },
        { name: "Sarai Heritage House", area: "Shahpura", price: "₹2,450", rating: "4.8", coordinates: [77.4332, 23.2025] },
        { name: "Sarai City Suites", area: "MP Nagar", price: "₹1,900", rating: "4.7", coordinates: [77.4356, 23.2334] },
        { name: "Sarai Green Escape", area: "Bawadiya Kalan", price: "₹2,150", rating: "4.6", coordinates: [77.4843, 23.1752] },
        { name: "Sarai Old City Courtyard", area: "Peer Gate", price: "₹1,650", rating: "4.7", coordinates: [77.3994, 23.2599] }
    ];

    const map = new mapboxgl.Map({
        container: mapContainer,
        style: "mapbox://styles/mapbox/light-v11",
        center: bhopalCenter,
        zoom: 11.2,
        cooperativeGestures: false
    });

    map.addControl(new mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    const mapLayerTrigger = document.querySelector(".map-layer-trigger");
    const mapLayerPanel = document.getElementById("map-layer-panel");
    const mapLayerClose = document.querySelector(".map-layer-close");
    const trafficToggle = document.getElementById("map-traffic-toggle");
    let trafficEnabled = false;

    const syncMapLayers = () => {
        if (!map.isStyleLoaded()) return;

        if (!map.getSource("map-traffic")) {
            map.addSource("map-traffic", {
                type: "vector",
                url: "mapbox://mapbox.mapbox-traffic-v1"
            });
        }

        if (!map.getLayer("map-traffic-lines")) {
            const firstSymbolLayer = map.getStyle().layers.find((layer) => layer.type === "symbol");
            map.addLayer({
                id: "map-traffic-lines",
                type: "line",
                source: "map-traffic",
                "source-layer": "traffic",
                layout: { "line-cap": "round", "line-join": "round", visibility: trafficEnabled ? "visible" : "none" },
                paint: {
                    "line-color": [
                        "match",
                        ["get", "congestion"],
                        "low", "#36a852",
                        "moderate", "#f2bd27",
                        "heavy", "#ed762e",
                        "severe", "#d93025",
                        "#8a9299"
                    ],
                    "line-width": ["interpolate", ["linear"], ["zoom"], 8, 1, 15, 4]
                }
            }, firstSymbolLayer?.id);
        } else {
            map.setLayoutProperty("map-traffic-lines", "visibility", trafficEnabled ? "visible" : "none");
        }
    };

    const mapStyles = {
        default: "mapbox://styles/mapbox/light-v11",
        satellite: "mapbox://styles/mapbox/satellite-streets-v12",
        terrain: "mapbox://styles/mapbox/outdoors-v12"
    };

    mapLayerTrigger?.addEventListener("click", () => {
        const isOpen = mapLayerTrigger.getAttribute("aria-expanded") === "true";
        mapLayerTrigger.setAttribute("aria-expanded", String(!isOpen));
        mapLayerPanel.hidden = isOpen;
    });

    mapLayerClose?.addEventListener("click", () => {
        mapLayerTrigger?.setAttribute("aria-expanded", "false");
        mapLayerPanel.hidden = true;
        mapLayerTrigger?.focus();
    });

    document.querySelectorAll('input[name="map-type"]').forEach((input) => {
        input.addEventListener("change", () => {
            if (!input.checked) return;
            map.setStyle(mapStyles[input.value]);
            map.once("style.load", syncMapLayers);
        });
    });

    trafficToggle?.addEventListener("change", () => {
        trafficEnabled = trafficToggle.checked;
        if (map.isStyleLoaded()) syncMapLayers();
        else map.once("style.load", syncMapLayers);
    });

    const createListingPopup = (coordinates) => {
        const content = document.createElement("article");
        content.className = "hotel-map-popup listing-location-popup";

        const kicker = document.createElement("p");
        kicker.className = "hotel-map-popup-kicker";
        kicker.textContent = "Your listing location";

        const title = document.createElement("h3");
        title.textContent = listingTitle;

        const details = document.createElement("div");
        const price = document.createElement("strong");
        price.textContent = listingPrice;
        const location = document.createElement("span");
        location.textContent = mapLocation || "Bhopal, Madhya Pradesh";
        details.append(price, location);

        content.append(kicker, title, details);
        return new mapboxgl.Popup({ offset: 20, closeButton: false }).setDOMContent(content);
    };

    const geocodeListing = async () => {
        if (!mapLocation) return;

        const endpoint = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(mapLocation)}.json?access_token=${encodeURIComponent(mapToken)}&limit=1&country=in&proximity=${bhopalCenter.join(",")}`;

        try {
            const response = await fetch(endpoint);
            if (!response.ok) throw new Error(`Geocoding failed with status ${response.status}`);

            const result = await response.json();
            const coordinates = result.features?.[0]?.center;
            if (!coordinates) return;

            const listingMarker = document.createElement("div");
            listingMarker.className = "listing-location-marker";
            listingMarker.setAttribute("aria-label", `Listing location: ${listingTitle}`);

            new mapboxgl.Marker({ element: listingMarker, anchor: "bottom" })
                .setLngLat(coordinates)
                .setPopup(createListingPopup(coordinates))
                .addTo(map);

            map.flyTo({ center: coordinates, zoom: 13, speed: 0.8, essential: true });
        } catch (error) {
            console.warn("Unable to geocode listing location.", error);
        }
    };

    geocodeListing();

    nearbyStays.forEach((stay) => {
        const marker = document.createElement("button");
        marker.className = "hotel-map-marker";
        marker.type = "button";
        marker.setAttribute("aria-label", `${stay.name}, ${stay.price} per night`);
        marker.innerHTML = `<span>${stay.price}</span>`;

        const popup = new mapboxgl.Popup({ offset: 18, closeButton: false })
            .setHTML(`
                <article class="hotel-map-popup">
                    <p class="hotel-map-popup-kicker">${stay.area}, Bhopal</p>
                    <h3>${stay.name}</h3>
                    <div><strong>${stay.price}</strong> <span>per night</span><b>★ ${stay.rating}</b></div>
                    <a href="/listings">Explore stays <span aria-hidden="true">↗</span></a>
                </article>
            `);

        new mapboxgl.Marker({ element: marker, anchor: "bottom" })
            .setLngLat(stay.coordinates)
            .setPopup(popup)
            .addTo(map);
    });

    const centerMarker = document.createElement("div");
    centerMarker.className = "bhopal-center-marker";
    centerMarker.setAttribute("aria-label", "Bhopal city center");

    new mapboxgl.Marker({ element: centerMarker })
        .setLngLat(bhopalCenter)
        .setPopup(new mapboxgl.Popup({ offset: 18, closeButton: false }).setHTML("<strong>Bhopal</strong><span class=\"map-center-popup\">Your stay, in the heart of Madhya Pradesh</span>"))
        .addTo(map);
}


