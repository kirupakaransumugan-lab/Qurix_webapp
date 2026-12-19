import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useLocation } from "react-router";
import { STRINGS } from "../i18n/strings.js";

// The website's language: "en" or "ta". Remembered on this device.
// The admin panel is always English, whatever the customer side shows.
const KEY = "qurix-lang";
const LangContext = createContext(null);

const saved = () => { try { return localStorage.getItem(KEY) === "ta" ? "ta" : "en"; } catch { return "en"; } };

// t("hero.title") -> the text in the chosen language. t("nav.cart", { n: 3 }) fills in {n}.
// Lists and tables come back as they are. A missing Tamil text shows the English one.
function lookup(lang, key, vars) {
  const entry = key.split(".").reduce((node, part) => node?.[part], STRINGS);
  if (!entry || !("en" in entry)) {
    if (import.meta.env.DEV) console.warn("No text for", key);
    return key;
  }
  const value = entry[lang] ?? entry.en;
  return typeof value === "string" && vars ? value.replace(/\{(\w+)\}/g, (all, name) => (name in vars ? vars[name] : all)) : value;
}

export function LangProvider({ children }) {
  const [chosen, setChosen] = useState(saved);   // read before the first paint, so Tamil never flashes English
  const lang = useLocation().pathname.startsWith("/admin") ? "en" : chosen;

  useEffect(() => { document.documentElement.lang = lang; }, [lang]);
  const setLang = useCallback((next) => {
    setChosen(next);
    try { localStorage.setItem(KEY, next); } catch { /* private mode: it just isn't remembered */ }
  }, []);
  const t = useCallback((key, vars) => lookup(lang, key, vars), [lang]);
  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);
