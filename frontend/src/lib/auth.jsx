import { createContext, useContext, useEffect, useState } from "react";
import { post, send } from "./api.js";

// Who is logged in. The login itself is a cookie that scripts can't read, so we ask the server.
// user: undefined while asking, null when nobody is logged in, or { id, name, email, role }
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [popup, setPopup] = useState(null);   // null, "login" or "register"

  useEffect(() => {
    const ac = new AbortController();
    // A server that never answers would hide Log in / Register for good: after 6 s, show them anyway
    const slow = setTimeout(() => setUser((now) => (now === undefined ? null : now)), 6000);
    fetch("/api/auth/me", { signal: ac.signal })
      .then((res) => (res.ok ? res.json() : { user: null }))
      .catch(() => ({ user: null }))
      // keep a login that finished while we were still asking; a late answer still logs them in
      .then((answer) => { clearTimeout(slow); if (!ac.signal.aborted) setUser((now) => now ?? answer.user ?? null); });
    return () => { clearTimeout(slow); ac.abort(); };
  }, []);

  const register = async (fields) => { const { user: who } = await post("/api/auth/register", fields); setUser(who); return who; };
  const login = async (fields) => { const { user: who } = await post("/api/auth/login", fields); setUser(who); return who; };
  const logout = async () => { await post("/api/auth/logout", {}); setUser(null); };
  const rename = async (name) => setUser((await send("PATCH", "/api/auth/me", { name })).user);
  const expired = () => setUser(null);        // the server says the login is over
  return <AuthContext.Provider value={{ user, register, login, logout, rename, expired, popup, setPopup }}>{children}</AuthContext.Provider>;
}

export const useAuth = () => useContext(AuthContext);
