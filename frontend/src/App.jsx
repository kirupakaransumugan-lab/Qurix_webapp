import { lazy, Suspense, useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router";
import Nav from "./components/Nav.jsx";
import AuthPopup from "./components/AuthPopup.jsx";
import Footer from "./components/Footer.jsx";
import Progress from "./components/Progress.jsx";
import Home from "./pages/Home.jsx";
import Shop from "./pages/Shop.jsx";
import Account, { Dashboard, Designs, Details, Orders, Project } from "./pages/Account.jsx";
import Cart from "./pages/Cart.jsx";
import StartProject from "./pages/StartProject.jsx";
import Placeholder from "./pages/Placeholder.jsx";
import { useLang } from "./lib/lang.jsx";

// Downloaded only when someone opens it, so customers never load the admin panel
const Admin = lazy(() => import("./pages/admin/Admin.jsx"));
const Legal = lazy(() => import("./pages/Legal.jsx"));   // long text that few visitors open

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
  const { t } = useLang();
  const inAdmin = useLocation().pathname.startsWith("/admin");   // has its own menu and no footer
  const [introSeen, setIntroSeen] = useState(false);
  return (
    <>
      {!inAdmin && <><Progress /><Nav /></>}
      <Routes>
        <Route path="/" element={<Home introSeen={introSeen} onIntroSeen={() => setIntroSeen(true)} />} />
        <Route path="/portfolio" element={<Placeholder title={t("pages.portfolio")} />} />
        <Route path="/shop" element={<Shop />} />
        <Route path="/cart" element={<Cart />} />
        <Route path="/start-project" element={<StartProject />} />
        <Route path="/checkout" element={<Placeholder title={t("pages.checkout")} />} />
        <Route path="/track" element={<Placeholder title={t("pages.track")} />} />
        <Route path="/account" element={<Account />}>
          <Route index element={<Dashboard />} />
          <Route path="orders" element={<Orders />} />
          <Route path="orders/:code" element={<Project />} />
          <Route path="designs" element={<Designs />} />
          <Route path="details" element={<Details />} />
        </Route>
        <Route path="/admin/*" element={<Suspense fallback={<main className="container page"><p className="muted" role="status">Loading…</p></main>}><Admin /></Suspense>} />
        <Route path="/terms" element={<Suspense fallback={null}><Legal doc="terms" /></Suspense>} />
        <Route path="/privacy" element={<Suspense fallback={null}><Legal doc="privacy" /></Suspense>} />
        <Route path="/refund-policy" element={<Suspense fallback={null}><Legal doc="refund" /></Suspense>} />
        <Route path="*" element={<Placeholder title={t("pages.notFound")} note={t("pages.notFoundNote")} />} />
      </Routes>
      {!inAdmin && <Footer />}
      <AuthPopup />
      <ScrollToHash />
    </>
  );
}
