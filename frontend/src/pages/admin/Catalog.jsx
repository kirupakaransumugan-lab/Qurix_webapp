import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { byService, isOrder, isQuote } from "../../lib/admin.js";
import { get, post, send } from "../../lib/api.js";
import { money } from "../../lib/money.js";
import { Card, Field, Icon, PageHead, Problem, Table, useAction, useAdmin } from "./parts.jsx";

const Switch = ({ on, label, ...button }) => <button type="button" role="switch" aria-checked={on} aria-label={label} className="adm-switch" {...button} />;

export function Services() {
  const { jobs, services } = useAdmin();
  const { busy, error, run } = useAction();
  const orders = byService(jobs.filter(isOrder)), quotes = byService(jobs.filter((j) => isQuote(j) && j.status !== "declined"));
  return (
    <>
      <PageHead title="Services" />
      <p className="adm-note">Turn a service off and customers can't choose it in the quote form. You can still make quotes for it here.</p>
      <Problem>{error}</Problem>
      <Card>
        <Table head={["Service", "Orders", "Open quotes", "Revenue", "Taking requests"]}
          rows={orders.map((s, i) => {
            const own = services.find((x) => x.name === s.key);
            return { key: s.key, cells: [<span className="adm-dotted"><i style={{ background: s.colour }} />{s.label}</span>, s.count, own ? quotes[i].count : "—", money(s.revenue),
              own ? <Switch on={own.active} label={`Take ${s.label} requests`} disabled={busy} onClick={() => run(() => send("PATCH", "/api/admin/services/" + encodeURIComponent(own.name), { active: !own.active }))} /> : <Link to="/admin/products">Manage products</Link>] };
          })} />
      </Card>
    </>
  );
}

function useCatalog() {
  const [state, setState] = useState({ products: null, error: "" });
  const load = useCallback(() => get("/api/admin/products").then(({ products }) => setState({ products, error: "" }), (e) => setState((s) => ({ ...s, error: e.message }))), []);
  useEffect(() => { load(); }, [load]);
  return { ...state, load };
}

export function Products() {
  const { products, error: loadError, load } = useCatalog();
  const { busy, error, run } = useAction();
  const flip = (p, key) => run(async () => { await send("PATCH", "/api/admin/products/" + p.id, { [key]: !p[key] }); await load(); });
  return (
    <>
      <PageHead title="Products"><Link to="/admin/products/new" className="adm-btn"><Icon name="plus" />Add product</Link></PageHead>
      <Problem>{loadError || error}</Problem>
      <Card>
        {products ? (
          <Table empty="Add your first product." head={["", "Name", "Category", "Price", "Offer", "In stock", "In the shop"]}
            rows={products.map((p) => ({ key: p.id, cells: [<span className="adm-photo">{p.imageUrl && <img src={p.imageUrl} alt="" loading="lazy" />}</span>, <Link to={"/admin/products/" + p.id}>{p.name}</Link>, p.category, p.price === null ? "Ask for price" : money(p.price),
              p.offerPrice ? <span className="adm-off">−{percentOff(p.price, p.offerPrice)}% · {money(p.offerPrice)}</span> : "—",
              <Switch on={p.inStock} label={`${p.name} in stock`} disabled={busy} onClick={() => flip(p, "inStock")} />, <Switch on={p.active} label={`Show ${p.name} in the shop`} disabled={busy} onClick={() => flip(p, "active")} />] }))} />
        ) : !loadError && <p className="adm-empty" role="status">Loading…</p>}
      </Card>
    </>
  );
}

const BADGES = ["New", "Popular", "Sale"];
const percentOff = (price, offer) => Math.round((1 - offer / price) * 100);
const priceAfter = (price, pct) => String(Math.round(price * (100 - pct)) / 100);   // whole cents, like the server
const PHOTO_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_TYPES = ["video/mp4", "video/quicktime", "video/webm"];
const MB = 1024 * 1024;
const MEDIA = { photo: { most: 2, types: PHOTO_TYPES, size: 5 * MB, wrong: "The photo must be a JPG, PNG or WebP picture.", big: "The photo can be 5 MB at most." },
                video: { most: 2, types: VIDEO_TYPES, size: 50 * MB, wrong: "The video must be an MP4, MOV or WebM file.", big: "The video can be 50 MB at most." } };

// Extra photos and videos. On a saved product they upload as soon as they're picked;
// on a new one they wait in `pending` and upload right after "Add product".
function MoreMedia({ product, reload, pending, setPending }) {
  const { busy, error, run } = useAction();
  const [problem, setProblem] = useState("");
  useEffect(() => () => pending?.forEach((m) => URL.revokeObjectURL(m.url)), []);   // eslint-disable-line react-hooks/exhaustive-deps
  const saved = (product?.media ?? []).map((m) => ({ ...m, saved: true }));
  const media = product ? saved : pending;
  const upload = (kind, file) => {
    if (!file) return;
    const rule = MEDIA[kind];
    if (!rule.types.includes(file.type)) return setProblem(rule.wrong);
    if (file.size > rule.size) return setProblem(rule.big);
    setProblem("");
    if (!product) return setPending((list) => [...list, { id: crypto.randomUUID(), type: kind, file, url: URL.createObjectURL(file) }]);
    run(async () => { await send("POST", `/api/admin/products/${product.id}/media/${kind}`, file); await reload(); });
  };
  const remove = (m) => {
    if (!m.saved) { URL.revokeObjectURL(m.url); return setPending((list) => list.filter((x) => x.id !== m.id)); }
    if (confirm(`Remove this ${m.type}?`)) run(async () => { await send("DELETE", `/api/admin/products/${product.id}/media/${m.id}`, {}); await reload(); });
  };
  return (
    <section className="adm-media" aria-label="More photos and videos">
      {["photo", "video"].map((kind) => {
        const list = media.filter((m) => m.type === kind);
        return (
          <div key={kind}>
            <small className="adm-media__head">{kind === "photo" ? "More photos" : "Videos"} <i>{list.length} / {MEDIA[kind].most}</i></small>
            <div className="adm-media__row">
              {list.map((m) => (
                <div key={m.id} className="adm-media__tile">
                  {kind === "photo" ? <img src={m.url} alt="" /> : <video src={m.url} muted preload="metadata" />}
                  <button type="button" className="adm-media__x" aria-label={`Remove this ${kind}`} disabled={busy} onClick={() => remove(m)}><Icon name="close" /></button>
                </div>
              ))}
              {list.length < MEDIA[kind].most && (
                <label className={"adm-media__tile adm-media__add" + (busy ? " is-busy" : "")}>
                  <input type="file" accept={MEDIA[kind].types.join(",")} disabled={busy} onChange={(e) => { upload(kind, e.target.files[0]); e.target.value = ""; }} />
                  <Icon name={kind === "photo" ? "image" : "plus"} /><span>{busy ? "Uploading…" : kind === "photo" ? "Add photo" : "Add video"}</span>
                </label>
              )}
            </div>
            <small className="adm-media__hint">{kind === "photo" ? "JPG, PNG or WebP · 5 MB each" : "MP4, MOV or WebM · 50 MB each · short clips work best"}</small>
          </div>
        );
      })}
      {!product && pending.length > 0 && <small className="adm-media__hint">These upload when you click “Add product”.</small>}
      <Problem>{problem || error}</Problem>
    </section>
  );
}

// A row of pick-one chips. The last chip opens a small box for a new category.
function Categories({ list, value, onChange }) {
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState("");
  const add = () => {
    const name = draft.trim().replace(/\s+/g, " ");
    if (!name) return;
    onChange(list.find((c) => c.toLowerCase() === name.toLowerCase()) ?? name);   // "cnc parts" picks "CNC Parts"
    setDraft(""); setAdding(false);
  };
  return (
    <div className="adm-chips" role="group" aria-label="Category">
      {list.map((c) => <button type="button" key={c} className="adm-chip" aria-pressed={c === value} onClick={() => onChange(c)}>{c === value && <Icon name="check" />}{c}</button>)}
      {adding ? (
        <span className="adm-chip-new">
          <input autoFocus value={draft} maxLength="60" placeholder="New category" aria-label="New category name" onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); add(); } if (e.key === "Escape") setAdding(false); }} />
          <button type="button" className="adm-btn" onClick={add} disabled={!draft.trim()}>Add</button>
          <button type="button" className="adm-chip-x" aria-label="Cancel" onClick={() => setAdding(false)}><Icon name="close" /></button>
        </span>
      ) : <button type="button" className="adm-chip adm-chip--add" onClick={() => setAdding(true)}><Icon name="plus" />New category</button>}
    </div>
  );
}

function Toggle({ on, onChange, title, hint }) {
  return (
    <div className="adm-toggle">
      <div><b>{title}</b><small>{hint}</small></div>
      <Switch on={on} label={title} onClick={() => onChange(!on)} />
    </div>
  );
}

export function Product() {
  const { id } = useParams();
  const go = useNavigate();
  const { products, error: loadError, load } = useCatalog();
  const { busy, error, run } = useAction();
  const [problem, setProblem] = useState("");
  const [form, setForm] = useState(null);
  const [photo, setPhoto] = useState(null);
  const [preview, setPreview] = useState(null);
  const [over, setOver] = useState(false);
  const [added, setAdded] = useState([]);
  const [pending, setPending] = useState([]);   // extra photos and videos picked before a new product is saved
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const adding = id === "new", back = ["/admin/products", "Products"];
  const p = adding ? {} : products?.find((x) => x.id === id);
  useEffect(() => {
    if (p && !form) setForm({ name: p.name ?? "", category: p.category ?? "", description: p.description ?? "", price: p.price ?? "", badge: p.badge ?? "", inStock: p.inStock ?? true, active: p.active ?? true,
      offerOn: p.offerPrice != null, offerPrice: p.offerPrice ?? "", offerPct: p.offerPrice ? percentOff(p.price, p.offerPrice) : "", offerEnds: p.offerEnds ?? "" });
  }, [p, form]);
  const title = adding ? "Add product" : p?.name ?? "Product";
  if (!products || !p || !form) return <><PageHead title={title} back={back} /><Problem>{loadError}</Problem>{!loadError && <p className="adm-empty">{products ? "This product doesn't exist." : "Loading…"}</p>}</>;

  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value?.target ? value.target.value : value }));
  const categories = [...new Set([...products.map((x) => x.category), ...added, form.category].filter(Boolean))].sort((a, b) => a.localeCompare(b));
  // The offer price and the % off fill each other in. The price is what gets saved; the % is worked out from it.
  const setOfferPrice = (e) => { const v = e.target.value; setForm((f) => ({ ...f, offerPrice: v, offerPct: v && f.price > 0 ? percentOff(f.price, v) : "" })); };
  const setOfferPct = (e) => { const v = e.target.value; setForm((f) => ({ ...f, offerPct: v, offerPrice: v && f.price > 0 ? priceAfter(f.price, v) : "" })); };
  const setPrice = (e) => { const v = e.target.value; setForm((f) => ({ ...f, price: v, offerPct: f.offerPrice && v > 0 ? percentOff(v, f.offerPrice) : "" })); };
  const pickCategory = (c) => { if (!categories.includes(c)) setAdded((a) => [...a, c]); set("category")(c); };

  const pick = (file) => {
    if (!file) return;
    if (!PHOTO_TYPES.includes(file.type)) return setProblem("The photo must be a JPG, PNG or WebP picture.");
    if (file.size > 5 * 1024 * 1024) return setProblem("The photo can be 5 MB at most.");
    setProblem(""); setPhoto(file); setPreview(URL.createObjectURL(file));
  };
  const drop = (e) => { e.preventDefault(); setOver(false); pick(e.dataTransfer.files[0]); };
  const submit = async (e) => {
    e.preventDefault();
    if (!form.category) return setProblem("Choose a category, or add a new one.");
    const { offerOn, offerPct, offerPrice, offerEnds, ...fields } = form;
    if (offerOn && !(Number(form.price) > 0)) return setProblem("Set the normal price before adding an offer.");
    if (offerOn && !(Number(offerPrice) > 0 && Number(offerPrice) < Number(form.price))) return setProblem("The offer price must be more than 0 and lower than the normal price.");
    const body = { ...fields, price: String(form.price), offerPrice: offerOn ? String(offerPrice) : null, offerEnds: offerOn ? offerEnds || null : null };
    setProblem("");
    const ok = await run(async () => {
      const saved = adding ? (await post("/api/admin/products", body)).id : id;
      if (!adding) await send("PATCH", "/api/admin/products/" + id, body);
      try {
        if (photo) await send("PUT", `/api/admin/products/${saved}/image`, photo);
        for (const m of adding ? pending : []) await send("POST", `/api/admin/products/${saved}/media/${m.type}`, m.file);
      } catch (err) {
        if (adding) { setPending([]); go("/admin/products/" + saved, { replace: true }); }   // so saving again doesn't add it twice
        throw new Error("The product is saved, but not every photo or video. Open it to add the missing ones. " + err.message);
      }
    });
    if (ok) go("/admin/products");
  };
  const image = preview ?? p.imageUrl;
  const price = Number(form.price);
  const offer = form.offerOn && Number(form.offerPrice) > 0 && Number(form.offerPrice) < price ? Number(form.offerPrice) : null;

  return (
    <>
      <PageHead title={title} back={back} />
      <form className="adm-pf" onSubmit={submit}>
        <div className="adm-pf__main">
          <section className="adm-pf__step">
            <h2><b>1</b>What is it?</h2>
            <Field label="Product name" name="name" required maxLength="120" placeholder="e.g. Steel wall bracket" value={form.name} onChange={set("name")} />
            <label className="adm-field"><span>Short description <i>optional</i></span>
              <textarea name="description" rows="3" maxLength="255" placeholder="One or two lines a customer sees under the name." value={form.description} onChange={set("description")} />
              <small className="adm-count">{form.description.length} / 255</small>
            </label>
          </section>

          <section className="adm-pf__step">
            <h2><b>2</b>Category</h2>
            <Categories list={categories} value={form.category} onChange={pickCategory} />
          </section>

          <section className="adm-pf__step">
            <h2><b>3</b>Price &amp; label</h2>
            <label className="adm-field"><span>Price</span>
              <span className="adm-affix"><em>LKR</em><input name="price" type="number" inputMode="decimal" min="0.01" max="9999999" step="0.01" placeholder="Leave empty for “Ask for price”" value={form.price} onChange={setPrice} /></span>
            </label>
            <div className="adm-field"><span>Label on the photo <i>optional</i></span>
              <div className="adm-chips">
                {BADGES.map((b) => <button type="button" key={b} className="adm-chip" aria-pressed={form.badge === b} onClick={() => set("badge")(form.badge === b ? "" : b)}>{b}</button>)}
                <input className="adm-chip-input" maxLength="20" placeholder="Or type your own" aria-label="Your own label" value={BADGES.includes(form.badge) ? "" : form.badge} onChange={set("badge")} />
              </div>
            </div>
          </section>

          <section className={"adm-pf__step adm-offer" + (form.offerOn ? " is-on" : "")}>
            <h2><b>4</b>Offer</h2>
            <Toggle on={form.offerOn} onChange={set("offerOn")} title="Put this product on offer" hint={price > 0 ? "Sell it for less for a while. The old price shows crossed out." : "Set the normal price first."} />
            {form.offerOn && (
              <>
                <div className="adm-offer__pair">
                  <label className="adm-field"><span>Offer price</span>
                    <span className="adm-affix"><em>LKR</em><input type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="e.g. 3800" value={form.offerPrice} onChange={setOfferPrice} disabled={!(price > 0)} /></span>
                  </label>
                  <span className="adm-offer__or" aria-hidden="true">or</span>
                  <label className="adm-field"><span>% off</span>
                    <span className="adm-affix adm-affix--end"><input type="number" inputMode="numeric" min="1" max="90" step="1" placeholder="e.g. 15" value={form.offerPct} onChange={setOfferPct} disabled={!(price > 0)} /><em>%</em></span>
                  </label>
                </div>
                {offer && <p className="adm-offer__sum"><b>−{percentOff(price, offer)}%</b> Customers save {money(price - offer)} and pay {money(offer)} instead of {money(price)}.</p>}
                <label className="adm-field"><span>Last day of the offer <i>optional, empty = until you turn it off</i></span>
                  <input type="date" value={form.offerEnds} onChange={set("offerEnds")} />
                </label>
              </>
            )}
            <p className="adm-note">A category offer from the <Link to="/admin/offers">Offers</Link> page can also apply. The customer always gets the lower price; offers don't add up.</p>
          </section>

          <section className="adm-pf__step">
            <h2><b>5</b>Visibility</h2>
            <Toggle on={form.inStock} onChange={set("inStock")} title="In stock" hint="Customers can add it to the cart." />
            <Toggle on={form.active} onChange={set("active")} title="Show in the shop" hint="Turn off to hide it without deleting it." />
          </section>
        </div>

        <aside className="adm-pf__side">
          <label className={"adm-drop" + (over ? " is-over" : "") + (image ? " has-photo" : "")}
            onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={drop}>
            <input type="file" accept={PHOTO_TYPES.join(",")} onChange={(e) => { pick(e.target.files[0]); e.target.value = ""; }} />
            {image ? <><img src={image} alt="" /><span className="adm-drop__change"><Icon name="image" />Change photo</span></>
              : <span className="adm-drop__empty"><Icon name="image" /><b>Drop a photo here</b><small>or click to choose · JPG, PNG or WebP · 5 MB at most</small></span>}
          </label>
          <MoreMedia product={adding ? null : p} reload={load} pending={pending} setPending={setPending} />

          <div className="adm-preview" aria-label="How it looks in the shop">
            <small className="adm-preview__head">Shop preview</small>
            <div className="adm-preview__card">
              <div className="adm-preview__img">{image ? <img src={image} alt="" /> : <Icon name="image" />}{form.badge && <span>{form.badge}</span>}{offer && <span className="adm-preview__off">−{percentOff(price, offer)}%</span>}</div>
              <small>{form.category || "Category"}</small>
              <b>{form.name || "Product name"}</b>
              {form.description && <p>{form.description}</p>}
              <div className="adm-preview__foot"><strong>{offer && <s>{money(price)}</s>}{form.price !== "" && price > 0 ? money(offer ?? price) : "Ask for price"}</strong><em className={form.inStock ? "is-in" : ""}>{form.inStock ? "In stock" : "Out of stock"}</em></div>
            </div>
            {!form.active && <small className="adm-preview__hidden">Hidden from the shop</small>}
          </div>
        </aside>

        <footer className="adm-pf__bar">
          <Problem>{problem || error}</Problem>
          <Link to="/admin/products" className="adm-btn adm-btn--line">Cancel</Link>
          <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : adding ? "Add product" : "Save changes"}</button>
        </footer>
      </form>
    </>
  );
}
