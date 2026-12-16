import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { CartProvider } from "./lib/cart.jsx";
import { SavedProvider } from "./lib/saved.jsx";
import App from "./App.jsx";
import "./styles/style.css";
import "./styles/app.css";
import "./styles/shop.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <CartProvider>
        <SavedProvider>
          <App />
        </SavedProvider>
      </CartProvider>
    </BrowserRouter>
  </StrictMode>
);
