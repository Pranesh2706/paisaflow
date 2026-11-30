import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { api, setToken, getToken, sessionStore } from "../lib/api";

const AuthContext = createContext(null);
const USER_KEY = "paisaflow_user";

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const saveSession = (token, user, remember = true) => {
    setToken(token, remember);
    sessionStore().setItem(USER_KEY, JSON.stringify(user));
    setUser(user);
  };

  const logout = useCallback(() => {
    setToken(null);
    localStorage.removeItem(USER_KEY);
    sessionStorage.removeItem(USER_KEY);
    setUser(null);
  }, []);

  // On app start: restore the saved session right away (works offline),
  // then confirm it with the server when online.
  useEffect(() => {
    const token = getToken();
    const saved = sessionStore().getItem(USER_KEY);

    if (!token || !saved) {
      logout();
      setLoading(false);
      return;
    }

    try {
      setUser(JSON.parse(saved));
    } catch {
      logout();
    }
    setLoading(false);

    api("/auth/me")
      .then(({ user }) => {
        sessionStore().setItem(USER_KEY, JSON.stringify(user));
        setUser(user);
      })
      .catch(() => {
        // 401 is handled by the logout event below.
        // No internet: keep the saved session so the app works offline.
      });
  }, [logout]);

  // api.js fires this when the server says the token is no longer valid.
  useEffect(() => {
    window.addEventListener("paisaflow:logout", logout);
    return () => window.removeEventListener("paisaflow:logout", logout);
  }, [logout]);

  const login = async (email, password, remember = true) => {
    try {
      const { token, user } = await api("/auth/login", {
        method: "POST",
        body: { email, password },
      });
      saveSession(token, user, remember);
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  const register = async (name, email, password) => {
    try {
      const { token, user } = await api("/auth/register", {
        method: "POST",
        body: { name, email, password },
      });
      saveSession(token, user); // logged in straight after signing up
      return { success: true };
    } catch (err) {
      return { success: false, message: err.message };
    }
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
