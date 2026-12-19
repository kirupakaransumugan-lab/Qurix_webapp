import { useCallback, useEffect, useState } from "react";
import { get, post, send } from "../../lib/api.js";
import { money } from "../../lib/money.js";
import { Card, Field, Icon, PageHead, Problem, useAction } from "./parts.jsx";

const FESTIVALS = ["Avurudu offer", "Christmas offer", "Deepavali offer", "Thai Pongal offer", "Vesak offer", "Ramadan offer"];
const PERCENTS = [10, 15, 20, 25];
const EXAMPLE = 10000;
const BLANK = { label: "", category: null, percent: "", startsOn: "", endsOn: "", active: true };

const showDay = (iso) => new Date(iso + "T00:00").toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
const daysBetween = (from, to) => Math.round((new Date(to + "T00:00") - new Date(from + "T00:00")) / 864e5);

// Same rule as the server: switched on and today between the first and last day (Sri Lanka dates).
function statusOf(o, today) {
  if (!o.active) return ["Off", "off"];
  if (today < o.startsOn) { const n = daysBetween(today, o.startsOn); return [n === 1 ? "Starts tomorrow" : `Starts in ${n} days`, "soon"]; }
  if (today > o.endsOn) return ["Ended", "off"];
  const left = daysBetween(today, o.endsOn);
  return [left === 0 ? "Running · last day" : `Running · ${left + 1} days left`, "on"];
}

function useOffers() {
  const [state, setState] = useState({ offers: null, today: "", products: [], error: "" });
  const load = useCallback(() => Promise.all([get("/api/admin/offers"), get("/api/admin/products")])
    .then(([o, p]) => setState({ ...o, products: p.products, error: "" }), (e) => setState((s) => ({ ...s, error: e.message }))), []);
  useEffect(() => { load(); }, [load]);
  return { ...state, load };
}

function OfferForm({ start, products, onDone, onCancel }) {
  const [form, setForm] = useState(start);
  const [problem, setProblem] = useState("");
  const { busy, error, run } = useAction();
  const set = (key) => (v) => setForm((f) => ({ ...f, [key]: v?.target ? v.target.value : v }));
  const categories = [...new Set(products.map((p) => p.category))].sort((a, b) => a.localeCompare(b));
  const reached = products.filter((p) => p.active && p.price && (form.category === null || p.category === form.category)).length;
  const pct = Number(form.percent);

  const submit = async (e) => {
    e.preventDefault();
    if (!(Number.isInteger(pct) && pct >= 1 && pct <= 90)) return setProblem("The offer must be between 1% and 90% off.");
    if (form.endsOn < form.startsOn) return setProblem("The last day can't be before the first day.");
    setProblem("");
    const body = { label: form.label, category: form.category, percent: pct, startsOn: form.startsOn, endsOn: form.endsOn, active: form.active };
    if (await run(() => (start.id ? send("PATCH", "/api/admin/offers/" + start.id, body) : post("/api/admin/offers", body)))) onDone();
  };

  return (
    <Card>
      <form className="adm-of" onSubmit={submit}>
        <h2>{start.id ? "Change offer" : "New offer"}</h2>
        <div className="adm-field"><span>Name customers see on the tag</span>
          <input required maxLength="60" placeholder="e.g. Avurudu offer" value={form.label} onChange={set("label")} />
          <div className="adm-chips">{FESTIVALS.map((f) => <button type="button" key={f} className="adm-chip adm-chip--sm" aria-pressed={form.label === f} onClick={() => set("label")(f)}>{f}</button>)}</div>
        </div>
        <div className="adm-field"><span>Which products</span>
          <div className="adm-chips" role="group" aria-label="Which products">
            <button type="button" className="adm-chip" aria-pressed={form.category === null} onClick={() => set("category")(null)}>{form.category === null && <Icon name="check" />}Every product</button>
            {categories.map((c) => <button type="button" key={c} className="adm-chip" aria-pressed={form.category === c} onClick={() => set("category")(c)}>{form.category === c && <Icon name="check" />}{c}</button>)}
          </div>
        </div>
        <div className="adm-field"><span>How much off</span>
          <div className="adm-chips">
            {PERCENTS.map((n) => <button type="button" key={n} className="adm-chip" aria-pressed={pct === n} onClick={() => set("percent")(String(n))}>{n}%</button>)}
            <span className="adm-affix adm-affix--end adm-of__pct"><input type="number" inputMode="numeric" min="1" max="90" step="1" required placeholder="Other" aria-label="Percent off" value={form.percent} onChange={set("percent")} /><em>%</em></span>
          </div>
        </div>
        <div className="adm-of__dates">
          <Field label="First day" type="date" required value={form.startsOn} onChange={set("startsOn")} />
          <Field label="Last day" type="date" required min={form.startsOn || undefined} value={form.endsOn} onChange={set("endsOn")} />
        </div>
        {pct >= 1 && pct <= 90 && (
          <p className="adm-offer__sum"><b>−{pct}%</b> A {money(EXAMPLE)} item will cost {money(Math.round(EXAMPLE * (100 - pct)) / 100)}. Reaches {reached} product{reached === 1 ? "" : "s"} with a price.</p>
        )}
        <p className="adm-note">If a product has its own offer too, the customer gets the lower price. Offers don't add up.</p>
        <Problem>{problem || error}</Problem>
        <div className="adm-of__actions">
          <button type="button" className="adm-btn adm-btn--line" onClick={onCancel}>Cancel</button>
          <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : start.id ? "Save changes" : "Create offer"}</button>
        </div>
      </form>
    </Card>
  );
}

const Switch = ({ on, label, ...button }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="adm-switch" {...button} />;

export default function Offers() {
  const { offers, today, products, error: loadError, load } = useOffers();
  const { busy, error, run } = useAction();
  const [editing, setEditing] = useState(null);   // BLANK for a new one, or an offer
  const done = () => { setEditing(null); load(); };
  const change = (o, body) => run(async () => { await send("PATCH", "/api/admin/offers/" + o.id, body); await load(); });
  const remove = (o) => window.confirm(`Delete "${o.label}"? This can't be undone.`) && run(async () => { await send("DELETE", "/api/admin/offers/" + o.id); await load(); });

  return (
    <>
      <PageHead title="Offers">{!editing && <button type="button" className="adm-btn" onClick={() => setEditing(BLANK)}><Icon name="plus" />New offer</button>}</PageHead>
      <p className="adm-note">Give % off a whole category, or the whole shop, for a festive season. It starts and stops by itself on the days you choose. For one product, use the Offer section on that product.</p>
      <Problem>{loadError || error}</Problem>
      {editing && <OfferForm key={editing.id ?? "new"} start={editing} products={products} onDone={done} onCancel={() => setEditing(null)} />}
      {offers ? (
        offers.length ? (
          <div className="adm-offers">
            {offers.map((o) => {
              const [label, tone] = statusOf(o, today);
              return (
                <article key={o.id} className={"adm-offer-card is-" + tone}>
                  <div className="adm-offer-card__pct">−{o.percent}<small>%</small></div>
                  <div className="adm-offer-card__body">
                    <h3>{o.label}</h3>
                    <p>{o.category ?? "Every product"}</p>
                    <p className="adm-offer-card__days">{showDay(o.startsOn)} – {showDay(o.endsOn)}</p>
                    <span className={"adm-offer-card__state is-" + tone}>{label}</span>
                  </div>
                  <div className="adm-offer-card__tools">
                    <Switch on={o.active} label={`${o.label} switched on`} disabled={busy} onClick={() => change(o, { active: !o.active })} />
                    <button type="button" className="adm-btn adm-btn--line" onClick={() => setEditing(o)}>Change</button>
                    <button type="button" className="adm-btn adm-btn--line adm-btn--danger" disabled={busy} onClick={() => remove(o)}>Delete</button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : !editing && <Card><p className="adm-empty">No offers yet. Make one for the next festive season with “New offer”.</p></Card>
      ) : !loadError && <p className="adm-empty" role="status">Loading…</p>}
    </>
  );
}
