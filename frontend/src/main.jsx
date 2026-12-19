import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router";
import { CartProvider } from "./lib/cart.jsx";
import { AuthProvider } from "./lib/auth.jsx";
import { LangProvider } from "./lib/lang.jsx";
import { SavedProvider } from "./lib/saved.jsx";
import App from "./App.jsx";
import "./styles/style.css";
import "./styles/app.css";
import "./styles/shop.css";
import "./styles/auth.css";
import "./styles/account.css";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <BrowserRouter>
      <LangProvider>
      <CartProvider>
        <SavedProvider>
          <AuthProvider>
            <App />
          </AuthProvider>
        </SavedProvider>
      </CartProvider>
      </LangProvider>
    </BrowserRouter>
  </StrictMode>
);
