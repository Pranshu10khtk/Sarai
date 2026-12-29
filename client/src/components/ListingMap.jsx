import { useEffect, useRef, useState } from "react";
import { useConfig } from "../context/ConfigContext.jsx";

const BHOPAL_CENTER = [77.4125, 23.2589];
const MAP_STYLES = {
  default: "mapbox://styles/mapbox/light-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
  terrain: "mapbox://styles/mapbox/outdoors-v12"
};

const NEARBY_STAYS = [
  { name: "Sarai Lakeview Retreat", area: "Upper Lake", price: "₹3,200", rating: "4.9", coordinates: [77.3478, 23.2446] },
  { name: "Sarai Heritage House", area: "Shahpura", price: "₹2,450", rating: "4.8", coordinates: [77.4332, 23.2025] },
  { name: "Sarai City Suites", area: "MP Nagar", price: "₹1,900", rating: "4.7", coordinates: [77.4356, 23.2334] },
  { name: "Sarai Green Escape", area: "Bawadiya Kalan", price: "₹2,150", rating: "4.6", coordinates: [77.4843, 23.1752] },
  { name: "Sarai Old City Courtyard", area: "Peer Gate", price: "₹1,650", rating: "4.7", coordinates: [77.3994, 23.2599] }
];

export default function ListingMap({ listing }) {
  const { mapToken } = useConfig();
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const trafficRef = useRef(false);

  const [layerPanelOpen, setLayerPanelOpen] = useState(false);
  const [mapType, setMapType] = useState("default");
  const [trafficEnabled, setTrafficEnabled] = useState(false);

  const mapLocation = [listing?.location, listing?.country].filter(Boolean).join(", ");
  const listingTitle = listing?.title || "Your listing";
  const listingPrice = listing?.price != null ? `₹${Number(listing.price).toLocaleString("en-IN")}` : "Price unavailable";

  const syncTrafficLayer = (mapInstance) => {
    if (!mapInstance || !mapInstance.isStyleLoaded()) return;

    if (!mapInstance.getSource("map-traffic")) {
      mapInstance.addSource("map-traffic", {
        type: "vector",
        url: "mapbox://mapbox.mapbox-traffic-v1"
      });
    }

    if (!mapInstance.getLayer("map-traffic-lines")) {
      const firstSymbolLayer = mapInstance.getStyle().layers.find((layer) => layer.type === "symbol");
      mapInstance.addLayer({
        id: "map-traffic-lines",
        type: "line",
        source: "map-traffic",
        "source-layer": "traffic",
        layout: {
          "line-cap": "round",
          "line-join": "round",
          visibility: trafficRef.current ? "visible" : "none"
        },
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
      mapInstance.setLayoutProperty("map-traffic-lines", "visibility", trafficRef.current ? "visible" : "none");
    }
  };

  useEffect(() => {
    if (!mapToken || !containerRef.current || !window.mapboxgl) return undefined;

    window.mapboxgl.accessToken = mapToken;
    const map = new window.mapboxgl.Map({
      container: containerRef.current,
      style: MAP_STYLES.default,
      center: BHOPAL_CENTER,
      zoom: 11.2,
      cooperativeGestures: false
    });
    mapRef.current = map;

    map.addControl(new window.mapboxgl.NavigationControl({ showCompass: false }), "top-right");

    NEARBY_STAYS.forEach((stay) => {
      const marker = document.createElement("button");
      marker.className = "hotel-map-marker";
      marker.type = "button";
      marker.setAttribute("aria-label", `${stay.name}, ${stay.price} per night`);
      marker.innerHTML = `<span>${stay.price}</span>`;

      const popup = new window.mapboxgl.Popup({ offset: 18, closeButton: false })
        .setHTML(`
          <article class="hotel-map-popup">
            <p class="hotel-map-popup-kicker">${stay.area}, Bhopal</p>
            <h3>${stay.name}</h3>
            <div><strong>${stay.price}</strong> <span>per night</span><b>★ ${stay.rating}</b></div>
            <a href="/listings">Explore stays <span aria-hidden="true">↗</span></a>
          </article>
        `);

      new window.mapboxgl.Marker({ element: marker, anchor: "bottom" })
        .setLngLat(stay.coordinates)
        .setPopup(popup)
        .addTo(map);
    });

    const centerMarker = document.createElement("div");
    centerMarker.className = "bhopal-center-marker";
    centerMarker.setAttribute("aria-label", "Bhopal city center");
    new window.mapboxgl.Marker({ element: centerMarker })
      .setLngLat(BHOPAL_CENTER)
      .setPopup(new window.mapboxgl.Popup({ offset: 18, closeButton: false }).setHTML('<strong>Bhopal</strong><span class="map-center-popup">Your stay, in the heart of Madhya Pradesh</span>'))
      .addTo(map);

    let cancelled = false;
    if (mapLocation) {
      const endpoint = `https://api.mapbox.com/geocoding/v5/mapbox.places/${encodeURIComponent(mapLocation)}.json?access_token=${encodeURIComponent(mapToken)}&limit=1&country=in&proximity=${BHOPAL_CENTER.join(",")}`;
      fetch(endpoint)
        .then((res) => (res.ok ? res.json() : null))
        .then((result) => {
          if (cancelled || !result) return;
          const coordinates = result.features?.[0]?.center;
          if (!coordinates) return;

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
          const loc = document.createElement("span");
          loc.textContent = mapLocation;
          details.append(price, loc);
          content.append(kicker, title, details);

          const listingMarker = document.createElement("div");
          listingMarker.className = "listing-location-marker";
          listingMarker.setAttribute("aria-label", `Listing location: ${listingTitle}`);

          new window.mapboxgl.Marker({ element: listingMarker, anchor: "bottom" })
            .setLngLat(coordinates)
            .setPopup(new window.mapboxgl.Popup({ offset: 20, closeButton: false }).setDOMContent(content))
            .addTo(map);

          map.flyTo({ center: coordinates, zoom: 13, speed: 0.8, essential: true });
        })
        .catch(() => {
          // Geocoding unavailable
        });
    }

    return () => {
      cancelled = true;
      map.remove();
      mapRef.current = null;
    };
  }, [mapToken, mapLocation, listingTitle, listingPrice]);

  const handleStyleChange = (nextType) => {
    setMapType(nextType);
    const map = mapRef.current;
    if (!map) return;
    map.setStyle(MAP_STYLES[nextType]);
    map.once("style.load", () => syncTrafficLayer(map));
  };

  const handleTrafficToggle = (checked) => {
    setTrafficEnabled(checked);
    trafficRef.current = checked;
    const map = mapRef.current;
    if (!map) return;
    if (map.isStyleLoaded()) syncTrafficLayer(map);
    else map.once("style.load", () => syncTrafficLayer(map));
  };

  return (
    <section className="map-section" aria-labelledby="map-heading">
      <div className="map-section-heading">
        <div>
          <h2 id="map-heading">Stay somewhere memorable</h2>
          <p>Browse Sarai homes around the lake, city centre, and quiet green neighbourhoods.</p>
        </div>
      </div>

      <div className="map-frame">
        {mapToken ? (
          <div id="map" ref={containerRef} aria-label="Map showing Sarai stays" />
        ) : (
          <div
            id="map"
            className="d-flex align-items-center justify-content-center text-muted"
            style={{ background: "#f1f5f4" }}
          >
            <p className="mb-0 px-3 text-center">
              Map preview is unavailable right now. Stay location: <strong>{mapLocation || "Not specified"}</strong>
            </p>
          </div>
        )}

        {mapToken && (
          <div className="map-layer-control">
            <button
              className="map-layer-trigger"
              type="button"
              aria-expanded={layerPanelOpen}
              aria-controls="map-layer-panel"
              onClick={() => setLayerPanelOpen((prev) => !prev)}
            >
              <i className="fa-solid fa-layer-group" aria-hidden="true" />
              <span>Layers</span>
            </button>
            {layerPanelOpen && (
              <section className="map-layer-panel" id="map-layer-panel" aria-label="Map layers">
                <div className="map-layer-panel-heading">
                  <h3>Map details</h3>
                  <button
                    className="map-layer-close"
                    type="button"
                    aria-label="Close map layers"
                    onClick={() => setLayerPanelOpen(false)}
                  >
                    <i className="fa-solid fa-xmark" aria-hidden="true" />
                  </button>
                </div>
                <fieldset className="map-type-options">
                  <legend>Map type</legend>
                  {[
                    { value: "default", label: "Default", icon: "fa-solid fa-map", swatch: "map-type-default" },
                    { value: "satellite", label: "Satellite", icon: "fa-solid fa-earth-asia", swatch: "map-type-satellite" },
                    { value: "terrain", label: "Terrain", icon: "fa-solid fa-mountain-sun", swatch: "map-type-terrain" }
                  ].map((opt) => (
                    <label key={opt.value} className="map-type-option">
                      <input
                        type="radio"
                        name="map-type"
                        value={opt.value}
                        checked={mapType === opt.value}
                        onChange={() => handleStyleChange(opt.value)}
                      />
                      <span className={`map-type-swatch ${opt.swatch}`} aria-hidden="true">
                        <i className={opt.icon} />
                      </span>
                      <span>{opt.label}</span>
                    </label>
                  ))}
                </fieldset>
                <div className="map-layer-divider" />
                <label className="map-overlay-option">
                  <input
                    type="checkbox"
                    id="map-traffic-toggle"
                    checked={trafficEnabled}
                    onChange={(e) => handleTrafficToggle(e.target.checked)}
                  />
                  <span><i className="fa-solid fa-car-side" aria-hidden="true" /> Traffic</span>
                </label>
              </section>
            )}
          </div>
        )}

        <div className="map-key" aria-label="Map legend">
          <span><i className="map-key-dot map-key-dot-stay" aria-hidden="true" /> Sarai stays</span>
          <span><i className="map-key-dot map-key-dot-city" aria-hidden="true" /> City center</span>
        </div>
      </div>
    </section>
  );
}
