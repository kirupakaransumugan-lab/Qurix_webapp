import { useCallback, useEffect, useState } from "react";

// Loads the catalogue. status is "loading", "error" or "ready".
// The fields of a product are explained in backend/app/starter_products.py
export function useProducts() {
  const [state, setState] = useState({ status: "loading", products: [] });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/products", { signal: ac.signal })
      .then((res) => {
        if (!res.ok) throw new Error(`Products request failed (${res.status})`);
        return res.json();
      })
      .then(({ products }) => {
        if (!Array.isArray(products)) throw new Error("Unexpected products response");
        setState({ status: "ready", products });
      })
      .catch((err) => {
        if (ac.signal.aborted) return;
        console.warn(err);
        setState({ status: "error", products: [] });
      });
    return () => ac.abort();
  }, [attempt]);

  const retry = useCallback(() => {
    setState({ status: "loading", products: [] });
    setAttempt((n) => n + 1);
  }, []);

  return { ...state, retry };
}

export const categoriesOf = (products) => [...new Set(products.map((p) => p.category).filter(Boolean))];
