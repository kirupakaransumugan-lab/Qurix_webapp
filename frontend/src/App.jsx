import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import Nav from "./components/Nav.jsx";
import Footer from "./components/Footer.jsx";
import Progress from "./components/Progress.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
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
        <Route path="/account" element={<Placeholder title="Account" />} />
        <Route path="*" element={<Placeholder title="Page not found" note="That page doesn't exist." />} />
      </Routes>
      <Footer />
      <ScrollToHash />
    </>
  );
}
