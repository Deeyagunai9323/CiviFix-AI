import { createContext, useContext, useEffect, useState } from "react";
import { getCurrentUser, loginUser, logoutUser, registerUser, updateProfile, changePassword } from "../services/authService";
import { KEYS } from "../services/storageService";

const AuthContext = createContext(null);
export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => getCurrentUser());
  useEffect(() => {
    function sync(event) {
      if (event.key === KEYS.session || event.key === KEYS.users || event.key === KEYS.settings || event.key === null) setUser(getCurrentUser());
    }
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);
  async function login(credentials) {
    const account = await loginUser(credentials);
    setUser(account);
    return account;
  }
  async function register(details) { return registerUser(details); }
  function logout() { logoutUser(); setUser(null); }
  function saveProfile(details) { const updated = updateProfile(details); setUser(updated); return updated; }
  return <AuthContext.Provider value={{ user, login, register, logout, saveProfile, changePassword, isAuthenticated: Boolean(user) }}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
