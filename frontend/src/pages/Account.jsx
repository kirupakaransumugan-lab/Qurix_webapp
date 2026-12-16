import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useOutletContext, useParams, useSearchParams } from "react-router";
import { get } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { whatsappLink } from "../lib/contact.js";
import { money } from "../lib/money.js";
import { describe, FILTERS, showDate, showSize, showYear, twoDigits } from "../lib/projects.js";

const Icon = ({ children }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
const Arrow = () => <Icon><path d="M4 12h16M14 6l6 6-6 6" /></Icon>;
const PLUS = <><rect x="3" y="3" width="18" height="18" rx="2" /><path d="M12 8v8M8 12h8" /></>;
const UPLOAD = <path d="M12 16V3M7 8l5-5 5 5M3 15v6h18v-6" />;
const CHAT = <><path d="M3 4h18v13H11l-4 4v-4H3z" /><path d="M8 10.500h.01M12 10.500h.01M16 10.500h.01" /></>;
const LAYERS = <path d="M12 3 2.500 8 12 13l9.500-5zM2.500 12 12 17l9.500-5M2.500 16 12 21l9.500-5" />;
const PAPER = <path d="M5 2.500h10l4 4v15H5zM14.500 3v4H19M8.500 11h7M8.500 14.500h7M8.500 18h4" />;
const CHECK = <><circle cx="12" cy="12" r="9.500" /><path d="m8 12.500 2.800 2.800L16 9.500" /></>;
const CALENDAR = <path d="M3.500 5h17v16h-17zM3.500 10h17M8 2.500V7M16 2.500V7" />;

// Everything under /account. Loads the customer's data once and hands it to the page inside.
export default function Account() {
  const { user, expired, setPopup } = useAuth();
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const id = user?.id;

  const load = useCallback(async (stillHere = () => true) => {
    setError("");
    try {
      const answer = await get("/api/account");
      if (stillHere()) setData(answer);
    } catch (err) {
      if (!stillHere()) return;
      if (err.status === 401) expired(); else setError(err.message);
    }
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    let here = true;
    setData(null);   // never show the last customer's orders to the next one
    if (id) load(() => here);
    return () => { here = false; };
  }, [id, load]);

  if (user === null) return (
    <main className="container page">
      <h1 className="cart__title">You're not logged in.</h1>
      <div className="account__go">
        <button type="button" className="btn btn--grad" onClick={() => setPopup("login")}>Log in</button>
        <button type="button" className="btn btn--ghost" onClick={() => setPopup("register")}>Register</button>
      </div>
    </main>
  );
  if (error) return (
    <main className="container page">
      <h1 className="cart__title">We couldn't load your account.</h1>
      <p className="form-error" role="alert">{error}</p>
      <button type="button" className="btn btn--grad" onClick={() => load()}>Try again</button>
    </main>
  );
  if (!data) return <main className="container page"><p className="muted" role="status">Loading your account…</p></main>;
  return <main className="dash shop-wrap"><Outlet context={data} /></main>;
}

function Row({ project }) {
  const { title, tags, image, label, active } = describe(project);
  return (
    <li>
      <Link className="job" to={"/account/orders/" + project.code}>
        <span className="job__img">{image && <img src={image} alt="" />}</span>
        <span className="job__name"><small>{project.code}</small><b>{title}</b><span className="job__tags">{tags.map((t) => <span key={t}>{t}</span>)}</span></span>
        <span className={"job__status" + (active ? "" : " is-over")}>{label}</span>
        <span className="job__date"><Icon>{CALENDAR}</Icon><span className="sr-only">Sent on </span>{showDate(project.created)}</span>
        <Arrow />
      </Link>
    </li>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const { projects, memberSince } = useOutletContext();
  const active = projects.filter(FILTERS.active[1]);
  const count = (filter) => projects.filter(FILTERS[filter][1]).length;
  const designs = projects.reduce((n, p) => n + (p.files?.length ?? 0), 0);
  const words = user.name.split(/\s+/);
  const initials = [words[0], words.length > 1 ? words.at(-1) : ""].map((w) => [...w][0] ?? "").join("").toUpperCase();
  return (
    <>
      <header className="dash__head">
        <div>
          <p className="dash__tag">Customer workspace <span>/ <i>01</i></span></p>
          <h1>Your workshop. <span className="t-grad">Your projects.</span></h1>
          <p>Track orders, manage designs and bring your next idea to life.</p>
        </div>
        <div className="dash__me">
          <span className="dash__face" aria-hidden="true">{initials}</span>
          <p>Welcome back, <b>{words[0]}</b><small>Member since {showYear(memberSince)}</small></p>
        </div>
      </header>

      <div className="dash__body">
        <section aria-labelledby="activeTitle">
          <h2 id="activeTitle">Active projects <small>{twoDigits(active.length)}</small></h2>
          {active.length
            ? <ul className="jobs">{active.slice(0, 4).map((p) => <Row key={p.code} project={p} />)}</ul>
            : (
              <div className="dash__empty">
                <p><b>{projects.length ? "Nothing in progress right now." : "Your first project starts here."}</b>Orders and quote requests you send while logged in show up here.</p>
                <div className="account__go"><Link to="/shop" className="btn btn--grad">Go to the shop</Link><Link to="/#quote" className="btn btn--ghost">Request a quote</Link></div>
              </div>
            )}
          <Link to="/account/orders" className="dash__more">Order history <Arrow /></Link>
        </section>

        <aside>
          <h2>Quick actions</h2>
          <ul className="dash__links">
            <li><Link to="/shop"><Icon>{PLUS}</Icon>Start a project<Arrow /></Link></li>
            <li><Link to="/?service=3D%20Printing#quote"><Icon>{UPLOAD}</Icon>Upload a design<Arrow /></Link></li>
            <li><Link to="/?service=CNC#quote"><Icon>{CHAT}</Icon>Request a quote<Arrow /></Link></li>
          </ul>
          <h2>Account overview</h2>
          <ul className="dash__links">
            <li><Link to="/account/designs"><Icon>{LAYERS}</Icon>Saved designs<b>{twoDigits(designs)}</b></Link></li>
            <li><Link to="/account/orders?show=quotes"><Icon>{PAPER}</Icon>Open quotes<b>{twoDigits(count("quotes"))}</b></Link></li>
            <li><Link to="/account/orders?show=completed"><Icon>{CHECK}</Icon>Completed orders<b>{twoDigits(count("completed"))}</b></Link></li>
          </ul>
          <Link to="/account/details" className="dash__more dash__more--plain">Account details <Arrow /></Link>
        </aside>
      </div>

      <section className="dash__cta">
        <img src="/media/account-cta.webp" alt="" />
        <h2>Have something in mind?</h2>
        <p>From a first sketch to a finished part, let's make it happen.</p>
        <Link to="/shop">Start a project <Arrow /></Link>
      </section>
    </>
  );
}

const Top = ({ title, back = "/account", backLabel = "Your account", children }) => (
  <header className="dash__top"><Link to={back} className="dash__back"><Arrow /> {backLabel}</Link><h1>{title}</h1>{children}</header>
);

export function Orders() {
  const { projects } = useOutletContext();
  const [params] = useSearchParams();
  const show = Object.hasOwn(FILTERS, params.get("show") ?? "") ? params.get("show") : "all";
  const list = projects.filter(FILTERS[show][1]);
  return (
    <>
      <Top title="Order history">
        <nav className="pills" aria-label="Filter">
          {Object.entries(FILTERS).map(([key, [label, test]]) => (
            <Link key={key} to={key === "all" ? "/account/orders" : "/account/orders?show=" + key} className={"pill" + (key === show ? " is-on" : "")} aria-current={key === show ? "true" : undefined}>{label} <small>{projects.filter(test).length}</small></Link>
          ))}
        </nav>
      </Top>
      {list.length ? <ul className="jobs">{list.map((p) => <Row key={p.code} project={p} />)}</ul> : <p className="muted">Nothing here yet.</p>}
    </>
  );
}

const Files = ({ files }) => (
  <ul className="dash__files">
    {files.map((f) => (
      <li key={f.id}><Icon>{PAPER}</Icon><span>{f.name}<small>{[f.code, showSize(f.size), f.created && showDate(f.created)].filter(Boolean).join(" · ")}</small></span><a href={"/api/account/designs/" + f.id} download aria-label={`Download ${f.name}`}>Download</a></li>
    ))}
  </ul>
);

export function Project() {
  const { code } = useParams();
  const p = useOutletContext().projects.find((x) => x.code === code);
  if (!p) return <Top title="We couldn't find that order." back="/account/orders" backLabel="Order history"><p className="muted">Check the number, or look in your order history.</p></Top>;
  const { title, label, active } = describe(p);
  const order = p.kind === "order";
  const facts = order
    ? [["Delivery", p.delivery === "courier" ? "Courier" : "Pick up in Jaffna"], ["Address", p.address], ["Note", p.note]]
    : [["Service", p.service], ["Quantity", p.quantity], ["Material", p.material], ["Colour", p.colour], ["Quality", p.quality], ["Free sanding & shining", p.finishing === null ? null : p.finishing ? "Yes" : "No"], ["Description", p.notes]];
  return (
    <>
      <Top title={title} back="/account/orders" backLabel="Order history">
        <p className="dash__state"><b>{p.code}</b><span className={"job__status" + (active ? "" : " is-over")}>{label}</span><span>Sent on {showDate(p.created)}</span></p>
      </Top>
      <div className="dash__project">
        {order && (
          <ul className="dash__items">
            {p.items.map((i, n) => <li key={n}><span>{i.qty} × {i.name}</span><b>{money(i.price * i.qty)}</b></li>)}
            <li><span>Subtotal, before delivery and discount</span><b>{money(p.subtotal)}</b></li>
          </ul>
        )}
        <dl>{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {p.files?.length > 0 && <Files files={p.files} />}
        <a className="btn btn--grad" href={whatsappLink(`Hello Qurix, I have a question about ${p.code}.`)} target="_blank" rel="noopener">Ask about this on WhatsApp</a>
      </div>
    </>
  );
}

export function Designs() {
  const { projects } = useOutletContext();
  const files = projects.flatMap((p) => (p.files ?? []).map((f) => ({ ...f, code: p.code, created: p.created })));
  return (
    <>
      <Top title="Saved designs"><p className="muted">The files you sent us with your quote requests.</p></Top>
      {files.length ? <Files files={files} /> : <Link to="/#quote" className="btn btn--grad">Upload a design</Link>}
    </>
  );
}

export function Details() {
  const { user, logout } = useAuth();
  const { memberSince } = useOutletContext();
  const [error, setError] = useState("");
  const facts = [["Name", user.name], ["Email", user.email], ["Member since", showDate(memberSince)], ...(user.role === "admin" ? [["Role", "Admin"]] : [])];
  return (
    <>
      <Top title="Account details" />
      <div className="dash__project">
        <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" className="btn btn--ghost" onClick={() => logout().catch((e) => setError(e.message))}>Log out</button>
      </div>
    </>
  );
}
