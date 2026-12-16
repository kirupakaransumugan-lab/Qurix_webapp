import { Fragment, useEffect, useState } from "react";
import { Link, useLocation } from "react-router";
import { useAuth } from "../lib/auth.jsx";
import { useCart } from "../lib/cart.jsx";

// The main words shown in the top bar. "#contact" is the footer, so it works on every page.
const LINKS = [
  ["/", "Home"], ["/shop", "Shop"], ["/#about", "About us"],
  ["/#faq", "FAQ"], ["#contact", "Contact"],
];
// The full-screen menu has those plus the home page sections
const MENU = [
  ...LINKS, ["/#capabilities", "Capabilities"], ["/#process", "Process"],
  ["/#reviews", "Reviews"], ["/shop", "Start a project"],
];
const SOCIAL = [
  ["YouTube", "https://www.youtube.com/channel/UCK0ZsDDDoSFVT_Kr2jJJ9-g"],
  ["Facebook", "https://web.facebook.com/profile.php?id=61566867220789/"],
  ["Instagram", "https://www.instagram.com/qurix3d/"],
  ["TikTok", "https://www.tiktok.com/@qurix3d/"],
];

export default function Nav() {
  const { count } = useCart();
  const { user, logout, setPopup } = useAuth();
  const { pathname, hash } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [stuck, setStuck] = useState(false);   // logging out failed
  const [lang, setLang] = useState("en");   // the site isn't translated yet

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 30);
    const onKey = (e) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("keydown", onKey);
    onScroll();
    return () => { window.removeEventListener("scroll", onScroll); document.removeEventListener("keydown", onKey); };
  }, []);

  useEffect(() => {
    document.body.classList.toggle("menu-open", open);
    return () => document.body.classList.remove("menu-open");
  }, [open]);

  const close = () => setOpen(false);
  const ask = (which) => () => { close(); setPopup(which); };   // opens the login or register popup
  const leave = () => logout().then(() => { setStuck(false); close(); }, () => setStuck(true));
  const logoutLabel = stuck ? "Log out failed, try again" : "Log out";
  return (
    <>
      <header className={"nav" + (scrolled ? " is-scrolled" : "")} id="nav">
        <div className="nav__inner">
          <Link to="/" className="brand" onClick={close}>qurix<sup>®</sup></Link>
          <p className="nav__tag">Designers and makers<span>Quality is our sign</span></p>
          <nav className="nav__quick" aria-label="Quick links">
            {LINKS.map(([to, label], i) => <Fragment key={to}>{i > 0 && <i aria-hidden="true">·</i>}<Link to={to} aria-current={to === pathname && (to !== "/" || !hash) ? "page" : undefined} onClick={close}>{label}</Link></Fragment>)}
          </nav>
          <Link to="/shop" className="nav__hi" onClick={close}>Start a project <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 18 18 6M8 6h10v10" /></svg></Link>
          <Link to="/cart" className="nav__cart" aria-label={`Cart, ${count} items`} onClick={close}>
            <svg viewBox="0 0 24 24"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>
            <i className="badge">{count}</i>
          </Link>
          {user && pathname.startsWith("/account") ? (
            <div className="nav__auth"><button type="button" onClick={leave}>{logoutLabel}</button></div>
          ) : user ? (
            <Link to="/account" className="nav__user" aria-label="Account" onClick={close}><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8" r="4.2" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></svg></Link>
          ) : (
            // invisible until we know whether someone is logged in, so it doesn't flash
            <div className="nav__auth" style={user === undefined ? { visibility: "hidden" } : undefined}>
              <button type="button" onClick={ask("login")}>Log in</button>
              <button type="button" className="nav__join" onClick={ask("register")}>Register</button>
            </div>
          )}
          <button className="nav__burger" type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="navLinks" onClick={() => setOpen(!open)}><span /><span /></button>
        </div>
      </header>

      <nav className={"menu" + (open ? " is-open" : "")} id="navLinks" aria-label="Main">
        <div className="menu__links">
          {MENU.map(([to, label], i) => <Link key={label} to={to} onClick={close}><small>0{i + 1}</small>{label}</Link>)}
        </div>
        <div className="menu__side">
          <p className="menu__tag">Welding · CNC · 3D printing<br />Jaffna, Sri Lanka</p>
          <div className="lang" role="group" aria-label="Language">
            {[["en", "EN"], ["ta", "த"], ["si", "සි"]].map(([code, label]) => (
              <button key={code} type="button" lang={code} className={lang === code ? "is-active" : undefined} onClick={() => setLang(code)}>{label}</button>
            ))}
          </div>
          {user
            ? <div className="menu__auth"><Link to="/account" className="btn btn--grad" onClick={close}>Your account</Link><button type="button" className="btn btn--ghost" onClick={leave}>{logoutLabel}</button></div>
            : <div className="menu__auth"><button type="button" className="btn btn--ghost" onClick={ask("login")}>Log in</button><button type="button" className="btn btn--grad" onClick={ask("register")}>Register</button></div>}
          <ul className="social">
            {SOCIAL.map(([name, url]) => <li key={name}><a href={url} target="_blank" rel="noopener">{name}</a></li>)}
          </ul>
        </div>
      </nav>
    </>
  );
}
