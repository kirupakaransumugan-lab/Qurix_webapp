import { phoneInput, PHONE_EN } from "../../lib/checks.js";
import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router";
import { sum, whatsappNumber } from "../../lib/admin.js";
import { get, post } from "../../lib/api.js";
import { EMAIL, PHONE } from "../../lib/contact.js";
import { money } from "../../lib/money.js";
import { showDate } from "../../lib/projects.js";
import { Card, Field, Icon, PageHead, Problem, Table, useAction, useAdmin } from "./parts.jsx";

const STATES = { unpaid: ["Not paid", "amber"], part: ["Part paid", "blue"], overdue: ["Overdue", "red"], paid: ["Paid", "green"], cancelled: ["Cancelled", "grey"] };
const METHODS = { cash: "Cash", bank: "Bank transfer", card: "Card", other: "Other" };
const BACK = ["/admin/billing", "Billing"];
const showDay = (iso) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const isOwed = (b) => ["unpaid", "part", "overdue"].includes(b.status);
const State = ({ bill }) => <span className={"adm-pill is-" + STATES[bill.status][1]}>{STATES[bill.status][0]}</span>;

function useBilling() {
  const [state, setState] = useState({ bills: null, jobs: [], today: "", error: "" });
  const load = useCallback(() => get("/api/admin/billing").then((a) => setState({ ...a, error: "" }), (e) => setState((s) => ({ ...s, error: e.message }))), []);
  useEffect(() => { load(); }, [load]);
  return { ...state, load };
}

const Waiting = ({ error }) => (error ? <Problem>{error}</Problem> : <p className="adm-empty" role="status">Loading…</p>);

const FILTERS = { all: ["All", () => true], owed: ["To be paid", isOwed], overdue: ["Overdue", (b) => b.status === "overdue"], paid: ["Paid", (b) => b.status === "paid"], cancelled: ["Cancelled", (b) => b.status === "cancelled"] };

export function Billing() {
  const { can } = useAdmin();
  const { bills, jobs, today, error } = useBilling();
  const [params, setParams] = useSearchParams();
  const [text, setText] = useState("");
  const show = FILTERS[params.get("show")] ? params.get("show") : "all";
  if (!bills) return <><PageHead title="Billing" /><Waiting error={error} /></>;
  const received = bills.flatMap((b) => b.payments).filter((p) => !p.cancelled);
  const owed = bills.filter(isOwed), late = bills.filter((b) => b.status === "overdue");
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  const found = bills.filter((b) => FILTERS[show][1](b) && words.every((w) => [b.number, b.jobCode, b.customer, b.phone].join(" ").toLowerCase().includes(w)));
  const tiles = [
    ["Received today", sum(received.filter((p) => p.paidOn === today), (p) => p.amount)],
    ["Received this month", sum(received.filter((p) => p.paidOn.startsWith(today.slice(0, 7))), (p) => p.amount)],
    ["Still to be paid", sum(owed, (b) => b.balance), `${owed.length} bill${owed.length === 1 ? "" : "s"}`],
    ["Overdue", sum(late, (b) => b.balance), `${late.length} bill${late.length === 1 ? "" : "s"}`],
  ];
  return (
    <>
      <PageHead title="Billing">{can("billing.create") && <Link to="/admin/billing/new" className="adm-btn"><Icon name="plus" />New bill</Link>}</PageHead>
      <Problem>{error}</Problem>
      <div className="adm-bill-tiles">{tiles.map(([label, value, small]) => <div key={label} className="adm-card"><span>{label}</span><b>{money(value)}</b><small>{small}</small></div>)}</div>
      {jobs.length > 0 && (
        <Card title="Ready to bill" side={<small>{jobs.length}</small>} className="adm-bill-ready">
          <p className="adm-note">Confirmed work that has no bill yet.</p>
          <Table size={5} head={["Number", "Customer", "Amount", "Date", ""]}
            rows={jobs.map((j) => ({ key: j.code, cells: [j.code, <span className="adm-cut">{j.customer}</span>, money(j.amount), showDate(j.created), <Link className="adm-btn adm-btn--line" to={"/admin/billing/new?job=" + j.code}>Make bill</Link>] }))} />
        </Card>
      )}
      <nav className="adm-tabs adm-bill-tabs" aria-label="Filter">
        {Object.entries(FILTERS).map(([key, [label, test]]) => <button key={key} type="button" aria-pressed={key === show} onClick={() => setParams(key === "all" ? {} : { show: key })}>{label} <small>{bills.filter(test).length}</small></button>)}
        <input type="search" aria-label="Find a bill" placeholder="Bill, customer or phone" maxLength="60" value={text} onChange={(e) => setText(e.target.value)} />
      </nav>
      <Card>
        <Table key={show + text} empty={bills.length ? "No bills match." : "No bills yet."} head={["Bill", "Customer", "For", "Status", "Total", "Left to pay", "Pay by", "Date"]}
          rows={found.map((b) => ({ key: b.id, cells: [<Link to={"/admin/billing/" + b.id}>{b.number}</Link>, <span className="adm-cut">{b.customer}</span>, b.jobCode ?? "Other work", <State bill={b} />, money(b.total), isOwed(b) ? money(b.balance) : "—", b.dueOn ? showDay(b.dueOn) : "—", showDate(b.created)] }))} />
      </Card>
    </>
  );
}

const LINE = { name: "", qty: 1, price: "" };
const amount = (v) => Math.max(0, Number(v) || 0);

export function NewBill() {
  const { can } = useAdmin();
  const { bills, jobs, today, error: loadError } = useBilling();
  const { busy, error, run } = useAction();
  const [params, setParams] = useSearchParams();
  const [lines, setLines] = useState([LINE]);
  const [delivery, setDelivery] = useState(""), [discount, setDiscount] = useState("");
  const go = useNavigate();
  if (!bills) return <><PageHead title="New bill" back={BACK} /><Waiting error={loadError} /></>;
  const code = params.get("job") ?? "", job = jobs.find((j) => j.code === code);
  const gone = code && !job;
  const set = (i, fields) => setLines(lines.map((l, n) => (n === i ? { ...l, ...fields } : l)));
  const subtotal = job ? job.amount : sum(lines, (l) => amount(l.qty) * amount(l.price));
  const total = Math.round((subtotal + amount(delivery) - amount(discount)) * 100) / 100;
  const submit = async (e) => {
    e.preventDefault();
    const { customer, phone, address, dueOn, note } = Object.fromEntries(new FormData(e.currentTarget));
    const what = job ? { jobCode: code } : { customer, phone, address, items: lines.map((l) => ({ ...l, qty: +l.qty })) };
    let id;
    if (await run(async () => { ({ id } = await post("/api/admin/billing/invoices", { ...what, delivery, discount, dueOn, note })); })) go("/admin/billing/" + id, { replace: true });
  };
  return (
    <>
      <PageHead title="New bill" back={BACK} />
      {gone && <Problem>{code} can't be billed: it already has a bill, or the work isn't confirmed yet.</Problem>}
      <Card>
        <form className="adm-form" onSubmit={submit}>
          <Field label="What is it for?">
            <select value={job ? code : ""} onChange={(e) => setParams(e.target.value ? { job: e.target.value } : {}, { replace: true })}>
              <option value="">Other work (type it in)</option>
              {jobs.map((j) => <option key={j.code} value={j.code}>{j.code} · {j.customer} · {money(j.amount)}</option>)}
            </select>
          </Field>
          {job ? (
            <p className="adm-note">Customer: {job.customer}, {job.phone}. The items and prices come from {code} and can't be changed here.</p>
          ) : (
            <>
              <Field label="Customer name" name="customer" required minLength="2" maxLength="100" autoComplete="off" />
              <Field label="Phone" name="phone" required {...phoneInput(PHONE_EN)} autoComplete="off" />
              <Field label="Address (optional)" name="address" maxLength="500" autoComplete="off" />
              <fieldset>
                <legend>Items</legend>
                {lines.map((l, i) => (
                  <div key={i} className="adm-line-item adm-line-item--bill">
                    <input aria-label="Item" placeholder="What was done" required maxLength="120" value={l.name} onChange={(e) => set(i, { name: e.target.value })} />
                    <input aria-label="Quantity" type="number" min="1" max="999" required value={l.qty} onChange={(e) => set(i, { qty: e.target.value })} />
                    <input aria-label="Price each, LKR" placeholder="Price each" type="number" inputMode="decimal" min="0.01" max="9999999" step="0.01" required value={l.price} onChange={(e) => set(i, { price: e.target.value })} />
                    <button type="button" aria-label="Remove this item" disabled={lines.length === 1} onClick={() => setLines(lines.filter((_, n) => n !== i))}>×</button>
                  </div>
                ))}
                <button type="button" className="adm-btn adm-btn--line" disabled={lines.length >= 50} onClick={() => setLines([...lines, LINE])}><Icon name="plus" />Add an item</button>
              </fieldset>
            </>
          )}
          <Field label="Delivery in LKR (optional)" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={delivery} onChange={(e) => setDelivery(e.target.value)} />
          {can("billing.discount") && <Field label="Discount in LKR (optional)" type="number" inputMode="decimal" min="0" max="9999999" step="0.01" value={discount} onChange={(e) => setDiscount(e.target.value)} />}
          <Field label="Pay by (optional)" name="dueOn" type="date" min={today} />
          <Field label="Note on the bill (optional)"><textarea name="note" rows="2" maxLength="500" /></Field>
          <p className="adm-total">To pay <b>{money(Math.max(0, total))}</b></p>
          <p className="adm-note">Please check it first. A saved bill can't be changed, only cancelled and made again.</p>
          <Problem>{error}</Problem>
          <button className="adm-btn" disabled={busy || total <= 0 || gone}>{busy ? "Saving…" : "Save bill"}</button>
        </form>
      </Card>
    </>
  );
}

function PaymentForm({ bill, today, load }) {
  const { busy, error, run } = useAction();
  const [key, setKey] = useState(newKey);   // the same key on a second try, so one payment is never saved twice
  const submit = async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (await run(async () => { await post(`/api/admin/billing/invoices/${bill.id}/payments`, { ...fields, key }); await load(); })) setKey(newKey());
  };
  return (
    <Card title="Record a payment">
      <form className="adm-form" onSubmit={submit} key={key}>
        <Field label={`Amount in LKR (${money(bill.balance)} left)`} name="amount" type="number" inputMode="decimal" min="0.01" max={bill.balance} step="0.01" required defaultValue={bill.balance} />
        <Field label="How was it paid?"><select name="method">{Object.entries(METHODS).map(([k, label]) => <option key={k} value={k}>{label}</option>)}</select></Field>
        <Field label="Paid on" name="paidOn" type="date" required max={today} defaultValue={today} />
        <Field label="Reference (optional)" name="reference" maxLength="100" placeholder="Bank slip or card receipt number" autoComplete="off" />
        <Problem>{error}</Problem>
        <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : "Save payment"}</button>
      </form>
    </Card>
  );
}
const newKey = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");

// A button that first asks why
function CancelForm({ label, url, load }) {
  const { busy, error, run } = useAction();
  const [open, setOpen] = useState(false);
  const submit = async (e) => {
    e.preventDefault();
    const reason = new FormData(e.currentTarget).get("reason");
    if (await run(async () => { await post(url, { reason }); await load(); })) setOpen(false);
  };
  if (!open) return <button type="button" className="adm-btn adm-btn--line adm-btn--danger" onClick={() => setOpen(true)}>{label}</button>;
  return (
    <form className="adm-inline adm-cancel" onSubmit={submit}>
      <Field label="Why? Everyone who sees bills can read this." name="reason" required minLength="3" maxLength="200" autoFocus autoComplete="off" />
      <Problem>{error}</Problem>
      <div><button type="button" className="adm-btn adm-btn--line" onClick={() => setOpen(false)}>Keep it</button><button className="adm-btn" disabled={busy}>{busy ? "Saving…" : label}</button></div>
    </form>
  );
}

export function Bill() {
  const { id } = useParams();
  const { can } = useAdmin();
  const { bills, today, error, load } = useBilling();
  if (!bills) return <><PageHead title="Bill" back={BACK} /><Waiting error={error} /></>;
  const bill = bills.find((b) => String(b.id) === id);
  if (!bill) return <><PageHead title="Not found" back={BACK} /><p className="adm-empty">This bill doesn't exist.</p></>;
  const url = "/api/admin/billing/invoices/" + bill.id, counted = bill.payments.filter((p) => !p.cancelled);
  const message = `Hello ${bill.customer}, this is Qurix. Your bill ${bill.number} is ${money(bill.total)}.` + (isOwed(bill) ? (bill.paid ? ` You paid ${money(bill.paid)}, so ${money(bill.balance)} is left.` : "") + (bill.dueOn ? ` Please pay by ${showDay(bill.dueOn)}.` : "") : bill.status === "paid" ? " It is fully paid. Thank you!" : "");
  return (
    <>
      <PageHead title={bill.number} back={BACK}>
        <State bill={bill} />
        <button type="button" className="adm-btn" onClick={() => window.print()}>Print or save as PDF</button>
        {bill.status !== "cancelled" && <a className="adm-btn adm-btn--line" href={`https://wa.me/${whatsappNumber(bill.phone)}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener">Send on WhatsApp</a>}
      </PageHead>
      <Problem>{error}</Problem>
      <div className="adm-job adm-bill">
        <article className={"adm-paper" + (bill.status === "cancelled" ? " is-cancelled" : "")}>
          <header>
            <div><strong>qurix</strong><p>Qurix Designers And Makers<br />Jaffna, Sri Lanka<br />{PHONE}<br />{EMAIL}</p></div>
            <div><h2>Bill</h2><p>{bill.number}<br />{showDate(bill.created)}{bill.jobCode && <><br />For {bill.jobCode}</>}{bill.dueOn && <><br />Pay by {showDay(bill.dueOn)}</>}</p></div>
          </header>
          {bill.status === "cancelled" && <p className="adm-paper__stamp">Cancelled</p>}
          <p className="adm-paper__to"><small>To</small><b>{bill.customer}</b><br />{bill.phone}{bill.address && <><br />{bill.address}</>}</p>
          <table>
            <thead><tr><th>Item</th><th>Qty</th><th>Each</th><th>Amount</th></tr></thead>
            <tbody>{bill.items.map((i, n) => <tr key={n}><td>{i.name}</td><td>{i.qty}</td><td>{money(i.price)}</td><td>{money(i.qty * i.price)}</td></tr>)}</tbody>
          </table>
          <dl>
            {[["Subtotal", bill.subtotal, bill.delivery || bill.discount], ["Delivery", bill.delivery, bill.delivery], ["Discount", -bill.discount, bill.discount]].filter(([, , on]) => on).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v < 0 ? "− " + money(-v) : money(v)}</dd></div>)}
            <div className="is-total"><dt>Total</dt><dd>{money(bill.total)}</dd></div>
            {counted.map((p) => <div key={p.id}><dt>Paid {showDay(p.paidOn)}, {METHODS[p.method].toLowerCase()}</dt><dd>− {money(p.amount)}</dd></div>)}
            {counted.length > 0 && <div className="is-total"><dt>Left to pay</dt><dd>{money(bill.balance)}</dd></div>}
          </dl>
          {bill.note && <p className="adm-paper__note">{bill.note}</p>}
          <footer>Thank you for choosing Qurix.</footer>
        </article>
        <div>
          {isOwed(bill) && can("billing.payments") && <PaymentForm bill={bill} today={today} load={load} />}
          <Card title="Payments">
            {bill.payments.length ? (
              <ul className="adm-pays">
                {bill.payments.map((p) => (
                  <li key={p.id} className={p.cancelled ? "is-cancelled" : undefined}>
                    <p><b>{money(p.amount)}</b> {METHODS[p.method]}{p.reference && ` · ${p.reference}`}</p>
                    <small>Paid {showDay(p.paidOn)} · saved by {p.by ?? "a removed user"}</small>
                    {p.cancelled ? <small>Cancelled by {p.cancelledBy ?? "a removed user"}: {p.cancelReason}</small>
                      : can("billing.cancel") && bill.status !== "cancelled" && <CancelForm label="Cancel payment" url={`${url}/payments/${p.id}/cancel`} load={load} />}
                  </li>
                ))}
              </ul>
            ) : <p className="adm-empty">No payments yet.</p>}
          </Card>
          <Card title="History">
            <p className="adm-note">Made by {bill.by ?? "a removed user"} on {showDate(bill.created)}.</p>
            {bill.cancelled ? <p className="adm-note">Cancelled by {bill.cancelledBy ?? "a removed user"} on {showDate(bill.cancelled)}: {bill.cancelReason}</p>
              : can("billing.cancel") && (counted.length ? <p className="adm-note">To cancel this bill, cancel its payments first.</p> : <CancelForm label="Cancel this bill" url={url + "/cancel"} load={load} />)}
          </Card>
        </div>
      </div>
    </>
  );
}
