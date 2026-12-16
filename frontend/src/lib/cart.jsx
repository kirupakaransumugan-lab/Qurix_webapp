import { createContext, useContext, useEffect, useState } from "react";

// Guest cart: kept in the browser, so nobody needs an account to shop.
// Holds only ids and quantities. Prices must always come from the server.
const KEY = "qurix.cart";
const CartContext = createContext(null);

function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(saved) ? saved.filter((l) => l?.id && l.qty > 0) : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }) {
  const [lines, setLines] = useState(load);

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(lines)); } catch { /* storage blocked: cart lasts for this visit */ }
  }, [lines]);

  const add = (id, qty = 1) => setLines((prev) =>
    prev.some((l) => l.id === id)
      ? prev.map((l) => (l.id === id ? { ...l, qty: l.qty + qty } : l))
      : [...prev, { id, qty }]);

  const setQty = (id, qty) => setLines((prev) => prev.map((l) => (l.id === id ? { ...l, qty } : l)));
  const remove = (id) => setLines((prev) => prev.filter((l) => l.id !== id));
  const clear = () => setLines([]);

  const count = lines.reduce((n, l) => n + l.qty, 0);
  return <CartContext.Provider value={{ lines, count, add, setQty, remove, clear }}>{children}</CartContext.Provider>;
}

export const useCart = () => useContext(CartContext);
