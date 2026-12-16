import { createContext, useContext, useEffect, useState } from "react";
import { post } from "./api.js";

// Who is logged in. The login itself is a cookie that scripts can't read, so we ask the server.
// user: undefined while asking, null when nobody is logged in, or { id, name, email, role }
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [popup, setPopup] = useState(null);   // null, "login" or "register"

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/auth/me", { signal: ac.signal })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .catch(() => ({ user: null }))
      // keep a login that finished while we were still asking
      .then((answer) => { if (!ac.signal.aborted) setUser((now) => now ?? answer.user ?? null); });
    return () => ac.abort();
  }, []);

  const register = async (fields) => setUser((await post("/api/auth/register", fields)).user);
  const login = async (fields) => setUser((await post("/api/auth/login", fields)).user);
  const logout = async () => { await post("/api/auth/logout", {}); setUser(null); };
  const expired = () => setUser(null);        // the server says the login is over
  return <AuthContext.Provider value={{ user, register, login, logout, expired, popup, setPopup }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
