import { cleanPhone, phoneProblem, PHONE_EN } from "../../lib/checks.js";
import { useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { isFinished, isNew, isOrder, isProject, isQuote, nextStatus, SERVICES, serviceOf, valueOf, whatsappNumber } from "../../lib/admin.js";
import { get, post, send } from "../../lib/api.js";
import { money } from "../../lib/money.js";
import { describe, showDate, showSize, STATUSES } from "../../lib/projects.js";
import { Card, Field, Icon, PageHead, Pill, Problem, Table, useAction, useAdmin } from "./parts.jsx";

const change = (code, fields) => send("PATCH", "/api/admin/jobs/" + code, fields);
const worth = (j) => (valueOf(j) === null ? "No price yet" : money(valueOf(j)));

export const JobTable = ({ jobs, empty }) => (
  <Table empty={empty} head={["Number", "Project", "Customer", "Service", "Status", "Value", "Date"]}
    rows={jobs.map((j) => ({ key: j.code, cells: [<Link to={"/admin/jobs/" + j.code}>{j.code}</Link>, <span className="adm-cut">{describe(j).title}</span>, j.customer, serviceOf(j).label, <Pill job={j} />, worth(j), showDate(j.created)] }))} />
);

// A list with filter buttons; the choice is kept in the address, so Back works
function List({ title, add, jobs, filters, empty }) {
  const { can } = useAdmin();
  const [params, setParams] = useSearchParams();
  const show = filters[params.get("show")] ? params.get("show") : "all";
  return (
    <>
      <PageHead title={title}>{can("orders.manage") && <Link to={add[0]} className="adm-btn"><Icon name="plus" />{add[1]}</Link>}</PageHead>
      <nav className="adm-tabs" aria-label="Filter">
        {Object.entries(filters).map(([key, [label, test]]) => <button key={key} type="button" aria-pressed={key === show} onClick={() => setParams(key === "all" ? {} : { show: key })}>{label} <small>{jobs.filter(test).length}</small></button>)}
      </nav>
      <Card><JobTable key={show} jobs={jobs.filter(filters[show][1])} empty={empty} /></Card>
    </>
  );
}

export function Orders() {
  const { jobs } = useAdmin();
  return <List title="Orders" add={["/admin/orders/new", "New order"]} jobs={jobs.filter(isOrder)} empty="No orders here yet."
    filters={{ all: ["All", () => true], new: ["New", isNew], active: ["In progress", isProject], done: ["Completed", isFinished], cancelled: ["Cancelled", (j) => j.status === "cancelled"] }} />;
}

export function Quotes() {
  const { jobs } = useAdmin();
  return <List title="Quotes" add={["/admin/quotes/new", "New quote"]} jobs={jobs.filter(isQuote)} empty="No quote requests here. Accepted quotes move to Orders."
    filters={{ all: ["All", () => true], new: ["Needs a price", isNew], quoted: ["Waiting for customer", (j) => j.status === "quoted"], declined: ["Declined", (j) => j.status === "declined"] }} />;
}

export function Projects() {
  const { jobs, can } = useAdmin();
  const { busy, error, run } = useAction();
  const columns = [["Confirmed", ["confirmed", "accepted"]], ["In production", ["in_production"]], ["Ready", ["ready"]]];
  return (
    <>
      <PageHead title="Projects" />
      <Problem>{error}</Problem>
      <div className="adm-board">
        {columns.map(([title, statuses]) => {
          const list = jobs.filter((j) => statuses.includes(j.status));
          return (
            <Card key={title} title={title} side={<small>{list.length}</small>}>
              {list.map((j) => (
                <article key={j.code}>
                  <Link to={"/admin/jobs/" + j.code}><small>{j.code}</small><b>{describe(j).title}</b></Link>
                  <p>{j.customer} · {serviceOf(j).label}</p>
                  {can("orders.manage") && <button type="button" className="adm-btn adm-btn--line" disabled={busy} onClick={() => run(() => change(j.code, { status: nextStatus(j) }))}>Move to {STATUSES[j.kind][nextStatus(j)]} <Icon name="arrow" /></button>}
                </article>
              ))}
              {!list.length && <p className="adm-empty">Nothing here.</p>}
            </Card>
          );
        })}
      </div>
    </>
  );
}

function PriceForm({ job }) {
  const { busy, error, run } = useAction();
  const submit = (e) => {
    e.preventDefault();
    const price = new FormData(e.currentTarget).get("price");
    run(() => change(job.code, { price, ...(job.status === "new" && { status: "quoted" }) }));
  };
  return (
    <form onSubmit={submit} className="adm-inline">
      <Field label="Price (LKR)" name="price" type="number" inputMode="decimal" min="0.01" max="9999999" step="0.01" required defaultValue={job.price ?? ""} key={job.price} />
      <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : job.status === "new" ? "Save and mark as price ready" : "Save price"}</button>
      <Problem>{error}</Problem>
    </form>
  );
}

export function Job() {
  const { code } = useParams();
  const { jobs, people, can } = useAdmin();
  const { busy, error, run } = useAction();
  const job = jobs.find((j) => j.code === code);
  if (!job) return <><PageHead title="Not found" /><p className="adm-empty">There is no order or quote with the number {code}.</p></>;
  const order = job.kind === "order";
  const customer = people.find((p) => p.jobs.includes(job));
  const message = `Hello ${job.customer}, this is Qurix about ${job.code}. ` + ({ quoted: `Your price is ${worth(job)}. Shall we go ahead?`, ready: "It's ready!" }[job.status] ?? "");
  const facts = order
    ? [["Delivery", job.delivery === "courier" ? "Courier" : "Pick up in Jaffna"], ["Address", job.address], ["Note", job.note]]
    : [["Service", serviceOf(job).label], ["Quantity", job.quantity], ["Material", job.material], ["Colour", job.colour], ["Quality", job.quality], ["Free sanding & shining", job.finishing == null ? null : job.finishing ? "Yes" : "No"], ["Description", job.notes], ["Customer's budget", job.budget ? money(job.budget) : null]];
  return (
    <>
      <PageHead title={job.code} back={isOrder(job) ? ["/admin/orders", "Orders"] : ["/admin/quotes", "Quotes"]}><Pill job={job} /></PageHead>
      <div className="adm-job">
        <Card title={describe(job).title}>
          {order && (
            <ul className="adm-items">
              {job.items.map((i, n) => <li key={n}><span>{i.qty} × {i.name}</span><b>{money(i.qty * i.price)}</b></li>)}
              <li><span>Subtotal, before delivery and discount</span><b>{money(job.subtotal)}</b></li>
            </ul>
          )}
          <dl className="adm-facts">{[...facts, ["Sent on", showDate(job.created)]].filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
          {job.files?.length > 0 && (
            <>
              <h3>Files</h3>
              <ul className="adm-items">{job.files.map((f) => <li key={f.id}><span>{f.name} <small>{showSize(f.size)}</small></span><a href={"/api/admin/designs/" + f.id} download aria-label={`Download ${f.name}`}>Download</a></li>)}</ul>
              <p className="adm-note">Files come from customers. Scan them before opening.</p>
            </>
          )}
        </Card>
        <div>
          <Card title="Status">
            {!order && can("orders.manage") && <PriceForm job={job} />}
            <Field label="Status"><select value={job.status} disabled={busy || !can("orders.manage")} onChange={(e) => { const status = e.target.value; run(() => change(job.code, { status })); }}>{Object.entries(STATUSES[job.kind]).map(([key, label]) => <option key={key} value={key}>{label}</option>)}</select></Field>
            <Problem>{error}</Problem>
            <p className="adm-note">The customer sees this on their dashboard.</p>
            {can("billing.create") && (isProject(job) || isFinished(job)) && <Link className="adm-btn adm-btn--line adm-job__bill" to={"/admin/billing/new?job=" + job.code}><Icon name="money" />Make a bill</Link>}
          </Card>
          <Card title="Customer">
            <dl className="adm-facts"><div><dt>Name</dt><dd>{customer ? <Link to={"/admin/customers/" + customer.key}>{job.customer}</Link> : job.customer}</dd></div><div><dt>Phone</dt><dd><a href={"tel:" + job.phone.replace(/[^\d+]/g, "")}>{job.phone}</a></dd></div></dl>
            <a className="adm-btn" href={`https://wa.me/${whatsappNumber(job.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">Message on WhatsApp</a>
          </Card>
        </div>
      </div>
    </>
  );
}

// Name and phone. Typing a known customer's name offers their phone too.
function Who() {
  const { people } = useAdmin();
  const [params] = useSearchParams();
  const asked = people.find((p) => p.key === params.get("customer"));
  const [name, setName] = useState(asked?.name ?? ""), [phone, setPhone] = useState(asked?.phone ?? "");
  const typed = (value) => { setName(value); const known = people.filter((p) => p.name === value && p.phone); if (known.length === 1) setPhone(known[0].phone); };
  return (
    <>
      <Field label="Customer name" name="name" required minLength="2" maxLength="100" list="admPeople" autoComplete="off" value={name} onChange={(e) => typed(e.target.value)} />
      <datalist id="admPeople">{[...new Set(people.map((p) => p.name))].map((n) => <option key={n} value={n} />)}</datalist>
      <Field label="Phone" name="phone" type="tel" inputMode="tel" required maxLength="20" autoComplete="off" value={phone} onChange={(e) => { setPhone(cleanPhone(e.target.value)); e.target.setCustomValidity(PHONE_EN(phoneProblem(e.target.value))); }} />
    </>
  );
}

export function NewOrder() {
  const go = useNavigate();
  const { busy, error, run } = useAction();
  const [products, setProducts] = useState([]);
  const [lines, setLines] = useState([{ id: "", qty: 1 }]);
  const [delivery, setDelivery] = useState("pickup");
  const [problem, setProblem] = useState("");
  useEffect(() => { get("/api/products").then((a) => setProducts(a.products.filter((p) => p.inStock && p.price)), (e) => setProblem(e.message)); }, []);
  const set = (i, fields) => setLines(lines.map((l, n) => (n === i ? { ...l, ...fields } : l)));
  const total = lines.reduce((n, l) => n + (products.find((p) => p.id === l.id)?.price ?? 0) * (l.qty || 0), 0);
  const submit = async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    let code;
    if (await run(async () => { ({ code } = await post("/api/admin/orders", { ...fields, delivery, items: lines.map((l) => ({ id: l.id, qty: +l.qty })) })); })) go("/admin/jobs/" + code);
  };
  return (
    <>
      <PageHead title="New order" back={["/admin/orders", "Orders"]} />
      <Card>
        <form className="adm-form" onSubmit={submit}>
          <Who />
          <fieldset>
            <legend>Products</legend>
            {lines.map((l, i) => (
              <div key={i} className="adm-line-item">
                <select aria-label="Product" required value={l.id} onChange={(e) => set(i, { id: e.target.value })}><option value="">Choose a product</option>{products.filter((p) => p.id === l.id || !lines.some((x) => x.id === p.id)).map((p) => <option key={p.id} value={p.id}>{p.name} · {money(p.price)}</option>)}</select>
                <input aria-label="Quantity" type="number" min="1" max="999" required value={l.qty} onChange={(e) => set(i, { qty: e.target.value })} />
                <button type="button" aria-label="Remove this product" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, n) => n !== i))}>×</button>
              </div>
            ))}
            <button type="button" className="adm-btn adm-btn--line" onClick={() => setLines([...lines, { id: "", qty: 1 }])}><Icon name="plus" />Add a product</button>
            <p className="adm-note">Only products in stock with a price are listed. For custom work, make a quote instead.</p>
          </fieldset>
          <Field label="Delivery"><select value={delivery} onChange={(e) => setDelivery(e.target.value)}><option value="pickup">Pick up in Jaffna</option><option value="courier">Courier</option></select></Field>
          {delivery === "courier" && <Field label="Delivery address"><textarea name="address" rows="2" required minLength="5" maxLength="500" /></Field>}
          <Field label="Note (optional)"><textarea name="note" rows="2" maxLength="1000" /></Field>
          <Problem>{problem || error}</Problem>
          <p className="adm-total">Subtotal <b>{money(total)}</b></p>
          <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : "Create order"}</button>
        </form>
      </Card>
    </>
  );
}

export function NewQuote() {
  const go = useNavigate();
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    let code;
    if (await run(async () => { ({ code } = await post("/api/admin/quotes", fields)); })) go("/admin/jobs/" + code);
  };
  return (
    <>
      <PageHead title="New quote" back={["/admin/quotes", "Quotes"]} />
      <Card>
        <form className="adm-form" onSubmit={submit}>
          <Who />
          <Field label="Service"><select name="service">{SERVICES.filter((s) => s.key !== "Shop").map((s) => <option key={s.key} value={s.key}>{s.label}</option>)}</select></Field>
          <Field label="Quantity" name="quantity" type="number" min="1" max="999" defaultValue="1" required />
          <Field label="Describe the job"><textarea name="notes" rows="4" required maxLength="2000" placeholder="The first line becomes the project's name" /></Field>
          <Field label="Price in LKR (leave empty to add it later)" name="price" type="number" inputMode="decimal" min="0.01" max="9999999" step="0.01" />
          <Problem>{error}</Problem>
          <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : "Create quote"}</button>
        </form>
      </Card>
    </>
  );
}
