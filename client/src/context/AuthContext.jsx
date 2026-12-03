
import {
  createContext,
  useContext,
  useEffect,
  useState
} from "react";

import {
  loginUser,
  logoutUser,
  registerUser,
  updateProfile,
  changePassword,
  verifySession
} from "../services/authService";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Verify existing session on page refresh
  useEffect(() => {
    let cancelled = false;

    async function restoreSession() {
      try {
        const account = await verifySession();

        if (!cancelled) {
          setUser(account);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    restoreSession();

    return () => {
      cancelled = true;
    };
  }, []);

  // Login using backend
  async function login(credentials) {
    const account = await loginUser(credentials);

    setUser(account);

    return account;
  }

  // Register using backend
  async function register(details) {
    return registerUser(details);
  }

  // Logout and clear session
  async function logout() {
    try {
      await logoutUser();
    } finally {
      setUser(null);
    }
  }

  // Profile management
  async function saveProfile(details) {
    const updated = await updateProfile(details);

    setUser(updated);

    return updated;
  }

  // Change password and require login again
  async function updatePassword(details) {
    const result = await changePassword(details);

    setUser(null);

    return result;
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        login,
        register,
        logout,
        saveProfile,
        changePassword: updatePassword,
        isAuthenticated: Boolean(user)
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth must be used inside AuthProvider"
    );
  }

  return context;
}
