import { createContext, useContext, useEffect, useState } from "react";
import { post, send } from "./api.js";

// Who is logged in. The login itself is a cookie that scripts can't read, so we ask the server.
// user: undefined while asking, null when nobody is logged in, or { id, name, email, role }
const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(undefined);
  const [popup, setPopup] = useState(null);   // null, "login" or "register"
  const [prefill, setPrefill] = useState(null);   // { name, email } typed on a page before it asked them to register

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

  // Each answers either { user } (logged in) or { code: "sent", to, minutes } (type the emailed code next)
  const answer = (got) => { if (got.user) setUser(got.user); return got; };
  const register = async (fields) => answer(await post("/api/auth/register", fields));
  const login = async (fields) => answer(await post("/api/auth/login", fields));
  const google = async (credential) => answer(await post("/api/auth/google", { credential }));
  const enterCode = async (code) => answer(await post("/api/auth/code", { code }));
  const resendCode = () => post("/api/auth/code/resend", {});
  const forgot = (email) => post("/api/auth/forgot", { email });   // always { code: "sent" }, even for an unknown email
  const resetPassword = async (code, password) => answer(await post("/api/auth/reset", { code, password }));
  const logout = async () => { await post("/api/auth/logout", {}); setUser(null); };
  const rename = async (name) => setUser((await send("PATCH", "/api/auth/me", { name })).user);
  const expired = () => setUser(null);        // the server says the login is over
  return (
    <AuthContext.Provider value={{ user, register, login, google, enterCode, resendCode, forgot, resetPassword, logout, rename, expired, popup, setPopup, prefill, setPrefill }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
