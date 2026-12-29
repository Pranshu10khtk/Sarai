import { createContext, useContext, useEffect, useState } from "react";
import { api } from "../services/api.js";
import { DEFAULT_CATEGORIES } from "../utils/bookingUtils.js";

const ConfigContext = createContext(null);

export function ConfigProvider({ children }) {
  const [config, setConfig] = useState({
    mapToken: import.meta.env.VITE_MAP_TOKEN || "",
    listingCategories: DEFAULT_CATEGORIES,
    defaultImageUrl: "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b"
  });

  useEffect(() => {
    let active = true;
    api.getConfig()
      .then((data) => {
        if (!active || !data) return;
        setConfig({
          mapToken: data.mapToken || import.meta.env.VITE_MAP_TOKEN || "",
          listingCategories: Array.isArray(data.listingCategories) && data.listingCategories.length
            ? data.listingCategories
            : DEFAULT_CATEGORIES,
          defaultImageUrl: data.defaultImageUrl || "https://images.unsplash.com/photo-1552733407-5d5c46c3bb3b"
        });
      })
      .catch(() => {
        // Keep safe defaults
      });
    return () => { active = false; };
  }, []);

  return (
    <ConfigContext.Provider value={config}>
      {children}
    </ConfigContext.Provider>
  );
}

export function useConfig() {
  return useContext(ConfigContext);
}
