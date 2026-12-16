import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import Nav from "./components/Nav.jsx";
import AuthPopup from "./components/AuthPopup.jsx";
import Footer from "./components/Footer.jsx";
import Progress from "./components/Progress.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import Account, { Dashboard, Designs, Details, Orders, Project } from "./pages/Account.jsx";
import Cart from "./pages/Cart.jsx";
import Placeholder from "./pages/Placeholder.jsx";

// React Router doesn't scroll by itself: go to the #section, or to the top of a new page.
function ScrollToHash() {
  const { pathname, hash, key } = useLocation();
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
    else window.scrollTo(0, 0);
  }, [pathname, hash, key]);
  return null;
}

export default function App() {
  // The intro video plays once per visit, not on every return to the home page.
  const [introSeen, setIntroSeen] = useState(false);
  return (
    <>
      <Progress />
      <Nav />
      <Routes>
        <Route path="/" element={<Home introSeen={introSeen} onIntroSeen={() => setIntroSeen(true)} />} />
        <Route path="/portfolio" element={<Placeholder title="Portfolio" />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/checkout" element={<Placeholder title="Checkout" />} />
        <Route path="/track" element={<Placeholder title="Track your order" />} />
        <Route path="/account" element={<Account />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:code" element={<Project />} />
          <Route path="designs" element={<Designs />} />
          <Route path="details" element={<Details />} />
        </Route>
        <Route path="/terms" element={<Placeholder title="Terms of Service" />} />
        <Route path="/privacy" element={<Placeholder title="Privacy Policy" />} />
        <Route path="*" element={<Placeholder title="Page not found" note="That page doesn't exist." />} />
      </Routes>
      <Footer />
      <AuthPopup />
      <ScrollToHash />
    </>
  );
}
