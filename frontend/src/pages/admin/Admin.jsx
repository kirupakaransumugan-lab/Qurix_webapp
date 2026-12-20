import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate } from "react-router";
import { can, isStaff } from "../../lib/access.js";
import { customersOf, isNew, isOrder, isQuote, search } from "../../lib/admin.js";
import { get } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.jsx";
import { Bill, Billing, NewBill } from "./Billing.jsx";
import Dashboard, { Activity } from "./Dashboard.jsx";
import { Job, NewOrder, NewQuote, Orders, Projects, Quotes } from "./Jobs.jsx";
import { Customer, Customers, NewCustomer, User, Users } from "./People.jsx";
import { Product, Products, Services } from "./Catalog.jsx";
import Offers from "./Offers.jsx";
import { Reports, Settings } from "./Reports.jsx";
import { Icon } from "./parts.jsx";
import "../../styles/admin.css";

// address, name, the permission a second admin needs ("main" = main admins only), icon if it isn't the address
const PAGES = [
  ["", "Dashboard", "main", "home"], ["orders", "Orders", "orders.view"], ["projects", "Projects", "orders.view"], ["quotes", "Quotes", "orders.view"],
  ["billing", "Billing", "billing.view", "money"], ["customers", "Customers", "orders.view"], ["services", "Services", "catalog"], ["products", "Products", "catalog"],
  ["offers", "Offers", "catalog", "tag"], ["users", "Users", "main"], ["reports", "Reports", "main"],
];

function SearchBox({ data }) {
  const [text, setText] = useState("");
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const input = useRef(null);
  const go = useNavigate();
  const found = useMemo(() => (open ? search(text, data.jobs, data.people) : []), [open, text, data]);

  useEffect(() => {
    const onKey = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); input.current.focus(); input.current.select(); } };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const pick = (hit) => { setOpen(false); setText(""); input.current.blur(); go(hit.to); };
  const onKeyDown = (e) => {
    if (e.key === "Escape") { setOpen(false); input.current.blur(); }
    if (!found.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); setAt((at + (e.key === "ArrowDown" ? 1 : found.length - 1)) % found.length); }
    if (e.key === "Enter") pick(found[at] ?? found[0]);
  };
  return (
    <div className="adm-search" role="search" onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}>
      <Icon name="search" />
      <input ref={input} value={text} placeholder="Search orders, customers, projects…" aria-label="Search" role="combobox" aria-expanded={open && found.length > 0} aria-controls="admFound" aria-activedescendant={found[at] ? "admFound" + at : undefined} autoComplete="off" maxLength="100"
        onChange={(e) => { setText(e.target.value); setOpen(true); setAt(0); }} onFocus={() => setOpen(true)} onKeyDown={onKeyDown} />
      <kbd>Ctrl + K</kbd>
      {open && text.trim() && (
        <ul id="admFound" role="listbox" className="adm-pop">
          {found.map((f, i) => <li key={f.key} id={"admFound" + i} role="option" aria-selected={i === at} onPointerEnter={() => setAt(i)} onPointerDown={(e) => e.preventDefault()} onClick={() => pick(f)}><b>{f.title}</b><small>{f.sub}</small></li>)}
          {!found.length && <li className="adm-empty">Nothing found.</li>}
        </ul>
      )}
    </div>
  );
}

// A button with a panel that closes on Escape, a click elsewhere, or a choice
function Pop({ label, button, children }) {
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (!open) return;
    const away = (e) => { if (e.type === "keydown" ? e.key === "Escape" : !box.current.contains(e.target)) setOpen(false); };
    document.addEventListener("pointerdown", away);
    document.addEventListener("keydown", away);
    return () => { document.removeEventListener("pointerdown", away); document.removeEventListener("keydown", away); };
  }, [open]);
  return (
    <div className="adm-popbox" ref={box}>
      <button type="button" aria-label={label} aria-expanded={open} onClick={() => setOpen(!open)}>{button}</button>
      {open && <div className="adm-pop" onClick={(e) => { if (e.target.closest("a,button")) setOpen(false); }}>{children}</div>}
    </div>
  );
}

function Shell({ data, trouble, reload }) {
  const { user, logout } = useAuth();
  const { pathname } = useLocation();
  const [menu, setMenu] = useState(false);
  const [stuck, setStuck] = useState(false);
  const waiting = data.jobs.filter(isNew);
  const badges = { orders: waiting.filter(isOrder).length, quotes: waiting.filter(isQuote).length };
  const may = useCallback((permission) => can(user, permission), [user]);
  const context = useMemo(() => ({ ...data, reload, can: may }), [data, reload, may]);
  const pages = PAGES.filter(([, , need]) => may(need));
  useEffect(() => setMenu(false), [pathname]);
  useEffect(() => {
    const onKey = (e) => { if (e.key === "Escape") setMenu(false); };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);
  const item = ([to, label, , icon = to]) => <NavLink key={to} to={"/admin" + (to && "/" + to)} end={!to}><Icon name={icon} />{label}{badges[to] > 0 && <b aria-label={`${badges[to]} new`}>{badges[to]}</b>}</NavLink>;
  return (
    <div className={"adm" + (menu ? " is-open" : "")}>
      <aside className="adm-side" id="admSide">
        <Link to="/admin" className="brand">qurix<sup>®</sup></Link>
        <p>{user.role === "admin" ? "Admin panel" : "Staff panel"}</p>
        <nav aria-label="Admin">{pages.map(item)}<hr />{item(["settings", "Settings"])}</nav>
        <div className={"adm-status" + (trouble ? " is-bad" : "")} role="status"><b>System status</b><span>{trouble || "Server and database are working"}</span></div>
      </aside>
      <button type="button" className="adm-shade" aria-label="Close menu" onClick={() => setMenu(false)} />
      <div className="adm-main">
        {pathname.replace(/\/$/, "") === "/admin" && <img className="adm-hero" src="/media/account-cta.webp" alt="" />}
        <div className="adm-bar">
          <button type="button" className="adm-burger" aria-label="Open menu" aria-expanded={menu} aria-controls="admSide" onClick={() => setMenu(true)}><Icon name="menu" /></button>
          {may("orders.view") ? <SearchBox data={data} /> : <span className="adm-search" />}
          {may("orders.view") && <Pop label={`Notifications, ${waiting.length} waiting`} button={<span className={"adm-bell" + (waiting.length ? " is-on" : "")}><Icon name="bell" /></span>}>
            <h2>Waiting for you</h2>
            {waiting.slice(0, 8).map((j) => <Link key={j.code} to={"/admin/jobs/" + j.code}><b>{j.kind === "order" ? "New order" : "New quote request"} {j.code}</b><small>{j.customer}</small></Link>)}
            {!waiting.length && <p className="adm-empty">You're all caught up.</p>}
          </Pop>}
          <Pop label="Your menu" button={<><span className="adm-face" aria-hidden="true">{[...user.name][0].toUpperCase()}</span><span className="adm-me">{user.name.split(/\s+/)[0]}</span><Icon name="down" /></>}>
            <Link to="/admin/settings">Settings</Link>
            <Link to="/">View the website</Link>
            <button type="button" onClick={() => logout().catch(() => setStuck(true))}>Log out</button>
          </Pop>
        </div>
        {stuck && <p className="form-error" role="alert">Logging out failed. Please try again.</p>}
        <main><Outlet context={context} /></main>
      </div>
    </div>
  );
}

export default function Admin() {
  const { user, expired, setPopup } = useAuth();
  const [data, setData] = useState(null);
  const [trouble, setTrouble] = useState("");
  const admin = isStaff(user) ? user.id : null;
  const latest = useRef(0);

  const reload = useCallback(async () => {
    const mine = ++latest.current;
    try {
      const answer = await get("/api/admin/data");
      if (mine !== latest.current) return;   // a newer answer is on its way
      setData({ ...answer, people: customersOf(answer) });
      setTrouble("");
    } catch (err) {
      if (mine !== latest.current) return;
      if (err.status === 401) expired(); else setTrouble(err.message);
    }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    latest.current++;
    setData(null);
    if (!admin) return;
    reload();
    const timer = setInterval(() => { if (!document.hidden) reload(); }, 60_000);   // new orders show up by themselves
    return () => clearInterval(timer);
  }, [admin, reload]);

  if (user === undefined) return <main className="container page"><p className="muted" role="status">Loading…</p></main>;
  if (!user) return <main className="container page"><h1 className="cart__title">Please log in.</h1><div className="account__go"><button type="button" className="btn btn--grad" onClick={() => setPopup("login")}>Log in</button><Link to="/" className="btn btn--ghost">Back to home</Link></div></main>;
  if (!admin) return <main className="container page"><h1 className="cart__title">This page is for admins.</h1><Link to="/account" className="btn btn--grad">Your account</Link></main>;
  if (!data) return (
    <main className="container page">
      {trouble ? <><h1 className="cart__title">We couldn't load the admin panel.</h1><p className="form-error" role="alert">{trouble}</p><button type="button" className="btn btn--grad" onClick={reload}>Try again</button></> : <p className="muted" role="status">Loading the admin panel…</p>}
    </main>
  );
  // A second admin starts on their first page. Pages they can't use say so; the server refuses them anyway.
  const first = PAGES.find(([, , need]) => can(user, need));
  const only = (need, page) => (can(user, need) ? page : <p className="adm-empty">You don't have permission to see this page. Ask the main admin.</p>);
  return (
    <Routes>
      <Route element={<Shell data={data} trouble={trouble} reload={reload} />}>
        <Route index element={first?.[0] ? <Navigate to={"/admin/" + first[0]} replace /> : only("main", <Dashboard />)} />
        <Route path="billing" element={only("billing.view", <Billing />)} />
        <Route path="billing/new" element={only("billing.create", <NewBill />)} />
        <Route path="billing/:id" element={only("billing.view", <Bill />)} />
        <Route path="users/:id" element={only("main", <User />)} />
        <Route path="activity" element={only("main", <Activity />)} />
        <Route path="orders" element={only("orders.view", <Orders />)} />
        <Route path="orders/new" element={only("orders.manage", <NewOrder />)} />
        <Route path="projects" element={only("orders.view", <Projects />)} />
        <Route path="quotes" element={only("orders.view", <Quotes />)} />
        <Route path="quotes/new" element={only("orders.manage", <NewQuote />)} />
        <Route path="jobs/:code" element={only("orders.view", <Job />)} />
        <Route path="customers" element={only("orders.view", <Customers />)} />
        <Route path="customers/new" element={only("orders.manage", <NewCustomer />)} />
        <Route path="customers/:key" element={only("orders.view", <Customer />)} />
        <Route path="services" element={only("catalog", <Services />)} />
        <Route path="products" element={only("catalog", <Products />)} />
        <Route path="products/:id" element={only("catalog", <Product />)} />
        <Route path="offers" element={only("catalog", <Offers />)} />
        <Route path="users" element={only("main", <Users />)} />
        <Route path="reports" element={only("main", <Reports />)} />
        <Route path="settings" element={<Settings />} />
        <Route path="*" element={<p className="adm-empty">This page doesn't exist.</p>} />
      </Route>
    </Routes>
  );
}
