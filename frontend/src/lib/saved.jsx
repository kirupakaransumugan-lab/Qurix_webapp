import { createContext, useContext, useEffect, useState } from "react";

// Products marked with the heart. Kept in the browser, like the cart.
const KEY = "qurix.saved";
const SavedContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((id) => typeof id === "string") : [];
  } catch {
    return [];
  }
}

export function SavedProvider({ children }) {
  const [saved, setSaved] = useState(load);
  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(saved)); } catch { /* storage blocked: lasts for this visit */ }
  }, [saved]);
  const toggle = (id) => setSaved((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  return <SavedContext.Provider value={{ saved, toggle }}>{children}</SavedContext.Provider>;
}

export const useSaved = () => useContext(SavedContext);
