import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { api } from "../services/api.js";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const data = await api.me();
      setUser(data?.user || null);
      return data?.user || null;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  useEffect(() => {
    document.body.dataset.authenticated = user ? "true" : "false";
  }, [user]);

  const login = useCallback(async (credentials) => {
    const data = await api.login(credentials);
    setUser(data.user || null);
    return data;
  }, []);

  const signup = useCallback(async (payload) => {
    const data = await api.signup(payload);
    setUser(data.user || null);
    return data;
  }, []);

  const logout = useCallback(async () => {
    const data = await api.logout();
    setUser(null);
    return data;
  }, []);

  return (
    <AuthContext.Provider value={{ user, setUser, loading, refreshUser, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
