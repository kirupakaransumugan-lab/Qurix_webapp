import { useCallback, useEffect, useState } from "react";
import { Link, Outlet, useOutletContext, useParams, useSearchParams } from "react-router";
import { get } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { whatsappLink } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";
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

// describe() from lib/projects.js, in the customer's language
function useDescribe() {
  const { t } = useLang();
  const service = (s) => t("quote.services")[s] ?? s;
  return (p) => {
    const d = describe(p, {
      status: (kind, status) => t("account.statuses")[kind]?.[status],
      shopOrder: t("account.shopOrder"), piece: t("account.piece"), pieces: (n) => t("account.pieces", { n }),
      more: (n) => t("account.andMore", { n }), job: (s) => t("account.job", { service: service(s) }),
    });
    return p.kind === "quote" ? { ...d, tags: d.tags.map((tag) => (tag === p.service ? service(tag) : tag)) } : d;
  };
}

// Everything under /account. Loads the customer's data once and hands it to the page inside.
export default function Account() {
  const { user, expired, setPopup } = useAuth();
  const { t } = useLang();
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
      <h1 className="cart__title">{t("account.notIn")}</h1>
      <div className="account__go">
        <button type="button" className="btn btn--grad" onClick={() => setPopup("login")}>{t("common.logIn")}</button>
        <button type="button" className="btn btn--ghost" onClick={() => setPopup("register")}>{t("common.register")}</button>
      </div>
    </main>
  );
  if (error) return (
    <main className="container page">
      <h1 className="cart__title">{t("account.errorH")}</h1>
      <p className="form-error" role="alert">{error}</p>
      <button type="button" className="btn btn--grad" onClick={() => load()}>{t("common.tryAgain")}</button>
    </main>
  );
  if (!data) return <main className="container page"><p className="muted" role="status">{t("account.loading")}</p></main>;
  return <main className="dash shop-wrap"><Outlet context={data} /></main>;
}

function Row({ project }) {
  const { t } = useLang();
  const { title, tags, image, label, active } = useDescribe()(project);
  return (
    <li>
      <Link className="job" to={"/account/orders/" + project.code}>
        <span className="job__img">{image && <img src={image} alt="" />}</span>
        <span className="job__name"><small>{project.code}</small><b>{title}</b><span className="job__tags">{tags.map((t) => <span key={t}>{t}</span>)}</span></span>
        <span className={"job__status" + (active ? "" : " is-over")}>{label}</span>
        <span className="job__date"><Icon>{CALENDAR}</Icon><span className="sr-only">{t("account.sentOn")}</span>{showDate(project.created)}</span>
        <Arrow />
      </Link>
    </li>
  );
}

export function Dashboard() {
  const { user } = useAuth();
  const { t } = useLang();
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
          <p className="dash__tag">{t("account.tag")} <span>/ <i>01</i></span></p>
          <h1>{t("account.h1a")}<span className="t-grad">{t("account.h1b")}</span></h1>
          <p>{t("account.lead")}</p>
        </div>
        <div className="dash__me">
          <span className="dash__face" aria-hidden="true">{initials}</span>
          <p>{t("account.welcome")}<b>{words[0]}</b><small>{t("account.memberSince", { year: showYear(memberSince) })}</small></p>
        </div>
      </header>

      <div className="dash__body">
        <section aria-labelledby="activeTitle">
          <h2 id="activeTitle">{t("account.active")} <small>{twoDigits(active.length)}</small></h2>
          {active.length
            ? <ul className="jobs">{active.slice(0, 4).map((p) => <Row key={p.code} project={p} />)}</ul>
            : (
              <div className="dash__empty">
                <p><b>{t(projects.length ? "account.nothingNow" : "account.firstHere")}</b>{t("account.showsHere")}</p>
                <div className="account__go"><Link to="/shop" className="btn btn--grad">{t("common.goShop")}</Link><Link to="/#quote" className="btn btn--ghost">{t("account.requestQuote")}</Link></div>
              </div>
            )}
          <Link to="/account/orders" className="dash__more">{t("account.history")} <Arrow /></Link>
        </section>

        <aside>
          <h2>{t("account.quick")}</h2>
          <ul className="dash__links">
            <li><Link to="/start-project"><Icon>{PLUS}</Icon>{t("common.startProject")}<Arrow /></Link></li>
            <li><Link to="/?service=3D%20Printing#quote"><Icon>{UPLOAD}</Icon>{t("account.uploadDesign")}<Arrow /></Link></li>
            <li><Link to="/?service=CNC#quote"><Icon>{CHAT}</Icon>{t("account.requestQuote")}<Arrow /></Link></li>
          </ul>
          <h2>{t("account.overview")}</h2>
          <ul className="dash__links">
            <li><Link to="/account/designs"><Icon>{LAYERS}</Icon>{t("account.savedDesigns")}<b>{twoDigits(designs)}</b></Link></li>
            <li><Link to="/account/orders?show=quotes"><Icon>{PAPER}</Icon>{t("account.openQuotes")}<b>{twoDigits(count("quotes"))}</b></Link></li>
            <li><Link to="/account/orders?show=completed"><Icon>{CHECK}</Icon>{t("account.completed")}<b>{twoDigits(count("completed"))}</b></Link></li>
          </ul>
          <Link to="/account/details" className="dash__more dash__more--plain">{t("account.details")} <Arrow /></Link>
        </aside>
      </div>

      <section className="dash__cta">
        <img src="/media/account-cta.webp" alt="" />
        <h2>{t("account.ctaH")}</h2>
        <p>{t("account.ctaP")}</p>
        <Link to="/start-project">{t("common.startProject")} <Arrow /></Link>
      </section>
    </>
  );
}

function Top({ title, back = "/account", backLabel, children }) {
  const { t } = useLang();
  return <header className="dash__top"><Link to={back} className="dash__back"><Arrow /> {backLabel ?? t("nav.yourAccount")}</Link><h1>{title}</h1>{children}</header>;
}

export function Orders() {
  const { t } = useLang();
  const { projects } = useOutletContext();
  const [params] = useSearchParams();
  const show = Object.hasOwn(FILTERS, params.get("show") ?? "") ? params.get("show") : "all";
  const list = projects.filter(FILTERS[show][1]);
  return (
    <>
      <Top title={t("account.history")}>
        <nav className="pills" aria-label={t("account.filter")}>
          {Object.entries(FILTERS).map(([key, [, test]]) => (
            <Link key={key} to={key === "all" ? "/account/orders" : "/account/orders?show=" + key} className={"pill" + (key === show ? " is-on" : "")} aria-current={key === show ? "true" : undefined}>{t("account.filters")[key]} <small>{projects.filter(test).length}</small></Link>
          ))}
        </nav>
      </Top>
      {list.length ? <ul className="jobs">{list.map((p) => <Row key={p.code} project={p} />)}</ul> : <p className="muted">{t("account.nothingYet")}</p>}
    </>
  );
}

function Files({ files }) {
  const { t } = useLang();
  return (
  <ul className="dash__files">
    {files.map((f) => (
      <li key={f.id}><Icon>{PAPER}</Icon><span>{f.name}<small>{[f.code, showSize(f.size), f.created && showDate(f.created)].filter(Boolean).join(" · ")}</small></span><a href={"/api/account/designs/" + f.id} download aria-label={t("account.downloadAria", { name: f.name })}>{t("account.download")}</a></li>
    ))}
  </ul>
  );
}

export function Project() {
  const { code } = useParams();
  const { t } = useLang();
  const describeIt = useDescribe();
  const p = useOutletContext().projects.find((x) => x.code === code);
  if (!p) return <Top title={t("account.notFound")} back="/account/orders" backLabel={t("account.history")}><p className="muted">{t("account.notFoundP")}</p></Top>;
  const { title, label, active } = describeIt(p);
  const order = p.kind === "order";
  const f = t("account.facts");
  const facts = order
    ? [[f.delivery, t(p.delivery === "courier" ? "common.courier" : "common.pickup")], [f.address, p.address], [f.note, p.note]]
    : [[f.price, p.price && money(p.price)], [f.service, t("quote.services")[p.service] ?? p.service], [f.quantity, p.quantity], [f.material, p.material], [f.colour, t("quote.colours")[p.colour] ?? p.colour],
      [f.quality, t("quote.qualities")[p.quality] ?? p.quality], [f.finishing, p.finishing === null ? null : t(p.finishing ? "common.yes" : "common.no")], [f.description, p.notes], [f.budget, p.budget && money(p.budget)]];
  return (
    <>
      <Top title={title} back="/account/orders" backLabel={t("account.history")}>
        <p className="dash__state"><b>{p.code}</b><span className={"job__status" + (active ? "" : " is-over")}>{label}</span><span>{t("account.sentOnDate", { date: showDate(p.created) })}</span></p>
      </Top>
      <div className="dash__project">
        {order && (
          <ul className="dash__items">
            {p.items.map((i, n) => <li key={n}><span>{i.qty} × {i.name}</span><b>{money(i.price * i.qty)}</b></li>)}
            <li><span>{t("account.beforeExtras")}</span><b>{money(p.subtotal)}</b></li>
          </ul>
        )}
        <dl>{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {p.files?.length > 0 && <Files files={p.files} />}
        <a className="btn btn--grad" href={whatsappLink(`Hello Qurix, I have a question about ${p.code}.`)} target="_blank" rel="noopener">{t("account.askWhatsapp")}</a>
      </div>
    </>
  );
}

export function Designs() {
  const { t } = useLang();
  const { projects } = useOutletContext();
  const files = projects.flatMap((p) => (p.files ?? []).map((f) => ({ ...f, code: p.code, created: p.created })));
  return (
    <>
      <Top title={t("account.savedDesigns")}><p className="muted">{t("account.filesNote")}</p></Top>
      {files.length ? <Files files={files} /> : <Link to="/#quote" className="btn btn--grad">{t("account.uploadDesign")}</Link>}
    </>
  );
}

export function Details() {
  const { user, logout } = useAuth();
  const { t } = useLang();
  const { memberSince } = useOutletContext();
  const [error, setError] = useState("");
  const f = t("account.facts");
  const facts = [[f.name, user.name], [f.email, user.email], [f.memberSince, showDate(memberSince)], ...(user.role === "admin" ? [[f.role, t("account.admin")]] : [])];
  return (
    <>
      <Top title={t("account.details")} />
      <div className="dash__project">
        <dl>{facts.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button type="button" className="btn btn--ghost" onClick={() => logout().catch((e) => setError(e.message))}>{t("common.logOut")}</button>
      </div>
    </>
  );
}
