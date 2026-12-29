import { createContext, useCallback, useContext, useEffect, useState } from "react";

const FlashContext = createContext(null);

export function FlashProvider({ children }) {
  const [flash, setFlash] = useState(null);

  const showFlash = useCallback((type, message) => {
    if (!message) return;
    setFlash({ type, message, id: Date.now() });
  }, []);

  const showSuccess = useCallback((message) => showFlash("success", message), [showFlash]);
  const showError = useCallback((message) => showFlash("error", message), [showFlash]);
  const clearFlash = useCallback(() => setFlash(null), []);

  useEffect(() => {
    if (!flash) return undefined;
    const timer = window.setTimeout(() => setFlash(null), 5500);
    return () => window.clearTimeout(timer);
  }, [flash]);

  return (
    <FlashContext.Provider value={{ flash, showSuccess, showError, clearFlash }}>
      {children}
    </FlashContext.Provider>
  );
}

export function useFlash() {
  const ctx = useContext(FlashContext);
  if (!ctx) {
    throw new Error("useFlash must be used inside FlashProvider");
  }
  return ctx;
}
