import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import ContactFields from "../components/ContactFields.jsx";
import Stepper from "../components/Stepper.jsx";
import { Chips, COLOURS, FILE_ACCEPT, MAX_BYTES, ModelReport, SERVICES } from "../sections/Quote.jsx";
import { get, post } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { whatsappLink } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";
import { money } from "../lib/money.js";
import { isModel, useModelCheck } from "../lib/useModelCheck.js";

const BUDGETS = [5000, 20000, 50000, 100000];
const size = (b) => (b < 1024 * 1024 ? `${Math.ceil(b / 1024)} KB` : `${(b / 1024 / 1024).toFixed(1)} MB`);

// One long form in four numbered parts. Nothing is hidden by unmounting, so typed text and chosen files stay
// while a logged-out customer creates their account in the popup; they then place the order on this page.
export default function StartProject() {
  const { user, setPopup, setPrefill } = useAuth();
  const { t } = useLang();
  const [offered, setOffered] = useState(SERVICES);
  const [service, setService] = useState("");
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [material, setMaterial] = useState("PLA");
  const [colour, setColour] = useState("Black");
  const [quality, setQuality] = useState("Standard 0.4");
  const [copies, setCopies] = useState(1);
  const [budget, setBudget] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(null);
  const formRef = useRef(null);
  const typed = () => { const f = new FormData(formRef.current); return { name: f.get("name"), email: f.get("email") }; };

  useEffect(() => { if (sent) window.scrollTo({ top: 0, behavior: "instant" }); }, [sent]);   // after the thank-you screen is drawn
  useEffect(() => {
    get("/api/services").then(({ services }) => setOffered(SERVICES.filter((k) => services.includes(k))), () => {});
  }, []);

  const printing = service === "3D Printing";
  const tooBig = files.some((f) => f.size > MAX_BYTES);
  const check = useModelCheck(printing && files.length === 1 && !tooBig && isModel(files[0]) ? files[0] : null);
  const add = (list) => { if (list.length) setFiles((now) => [...now, ...list].slice(0, 5)); };
  const drag = (isOver) => (e) => { e.preventDefault(); setOver(isOver); };
  const name = (k) => t("quote.services")[k] ?? k;

  // The same rules as the server (validation.read_quote), so mistakes show before the account step
  const problem = (form) => {
    if (!service) return t("project.needService");
    if (printing && !files.length) return t("quote.needModel");
    if (!files.length && !form.get("notes")?.trim()) return t("quote.needSomething");
    if (files.length > 5) return t("quote.tooMany");
    if (tooBig) return t("quote.tooBig");
    return "";
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const form = new FormData(e.currentTarget);
    const wrong = problem(form);
    setError(wrong);
    if (wrong) return;
    if (!user) {   // everything is filled in: now the account, with what they already typed
      setPrefill(typed());
      return setPopup("register");
    }
    form.delete("email");
    for (const [k, v] of Object.entries({ service, quantity: copies, budget, ...(printing && { material, colour, quality }) })) form.set(k, v);
    if (!printing) form.delete("finishing");
    files.forEach((f) => form.append("files", f));
    setSending(true);
    try {
      setSent((await post("/api/quotes", form)).code);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  if (sent) return (
    <main className="container page sp">
      <div className="sp__done" role="status">
        <span className="label">{t("project.label")}</span>
        <h1>{t("project.doneH")}</h1>
        <p>{t("quote.yourCode")} <b>{sent}</b>. {t("project.doneP")}</p>
        <Link to={"/account/orders/" + sent} className="buy buy--big">{t("project.follow")}</Link>
        <a className="btn btn--ghost" href={whatsappLink(`Hello Qurix, I placed project ${sent} for ${service}.`)} target="_blank" rel="noopener">{t("quote.tellWhatsapp")}</a>
      </div>
    </main>
  );

  return (
    <main className="container page sp">
      <header className="sp__head">
        <span className="label">{t("project.label")}</span>
        <h1>{t("project.h1")}</h1>
        <p className="muted">{t("project.intro")}</p>
      </header>

      <form ref={formRef} className="sp__form" onSubmit={submit}>
        <section className="sp__sec">
          <h2><b>1</b>{t("project.s1")}</h2>
          <div className="sp__cats" role="group" aria-label={t("project.s1")}>
            {offered.map((k) => (
              <button key={k} type="button" className={"sp__cat" + (k === service ? " is-on" : "")} aria-pressed={k === service} onClick={() => { setService(k); setError(""); }}>
                <b>{name(k)}</b><small>{t("project.about")[k]}</small>
              </button>
            ))}
          </div>
        </section>

        <section className="sp__sec">
          <h2><b>2</b>{t("project.s2")}</h2>
          <label className={"drop" + (files.length ? " has-file" : "") + (over ? " is-over" : "")}
            onDragEnter={drag(true)} onDragOver={drag(true)} onDragLeave={drag(false)} onDrop={(e) => { drag(false)(e); add([...e.dataTransfer.files]); }}>
            <input type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => { add([...e.target.files]); e.target.value = ""; }} />
            <svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
            <strong>{t(printing ? "project.dropModel" : "project.drop")}</strong>
            <span>{t("project.dropHint")}</span>
          </label>
          {files.length > 0 && (
            <ul className="sp__files">
              {files.map((f, i) => (
                <li key={f.name + i} className={f.size > MAX_BYTES ? "is-bad" : ""}>
                  <span>{f.name}</span><small>{f.size > MAX_BYTES ? t("quote.fileTooBig") : size(f.size)}</small>
                  <button type="button" aria-label={t("project.removeFile", { name: f.name })} onClick={() => setFiles((now) => now.filter((_, j) => j !== i))}>×</button>
                </li>
              ))}
            </ul>
          )}
          {check.status === "checking" && <p className="muted" role="status">{t("quote.checking")}</p>}
          {check.status === "done" && <ModelReport model={check.model} />}
          {check.status === "error" && <p className="model__warn" role="alert">{check.error} {t("quote.stillSend")}</p>}

          <label className="input">
            <span className="field__l">{t("project.describe")}</span>
            <textarea className="textarea" name="notes" rows="4" maxLength="2000" placeholder={t("project.describeHint")} />
          </label>

          {printing && (
            <div className="sp__print">
              <div className="field"><Chips label={t("quote.material")} options={["PLA", "PLA+", "ABS+", "PETG", "TPU"]} value={material} onChange={setMaterial} /></div>
              <div className="field">
                <span className="field__l">{t("quote.colour")}</span>
                <div className="swatches">
                  {COLOURS.map(([c, hex]) => <button key={c} type="button" className={"sw" + (c === colour ? " is-on" : "")} style={{ "--c": hex }} title={t("quote.colours")[c]} aria-label={t("quote.colours")[c]} aria-pressed={c === colour} onClick={() => setColour(c)} />)}
                </div>
              </div>
              <div className="field"><Chips label={t("quote.quality")} options={["Fine 0.2", "Standard 0.4", "Fast 0.8"]} value={quality} onChange={setQuality} labelOf={(q) => t("quote.qualities")[q]} /></div>
              <label className="toggle"><input type="checkbox" name="finishing" value="true" defaultChecked /><span /> {t("quote.finishing")}</label>
            </div>
          )}
          <div className="field">
            <span className="field__l">{t("common.quantity")}</span>
            <Stepper value={copies} onChange={setCopies} />
          </div>
        </section>

        <section className="sp__sec">
          <h2><b>3</b>{t("project.s3")} <i>{t("project.optional")}</i></h2>
          <label className="input">
            <span className="field__l">{t("project.budget")}</span>
            <span className="sp__money"><em>LKR</em><input type="number" inputMode="numeric" min="1" max="9999999" step="1" placeholder={t("project.budgetHint")} value={budget} onChange={(e) => setBudget(e.target.value)} /></span>
          </label>
          <div className="chips" role="group" aria-label={t("project.budget")}>
            {BUDGETS.map((b) => <button key={b} type="button" className={"chip" + (String(b) === budget ? " is-on" : "")} aria-pressed={String(b) === budget} onClick={() => setBudget(String(b) === budget ? "" : String(b))}>{money(b)}</button>)}
          </div>
          <p className="muted sp__note">{t("project.budgetNote")}</p>
        </section>

        <section className="sp__sec">
          <h2><b>4</b>{t("project.s4")}</h2>
          <ContactFields defaultName={user?.name ?? ""} />
          {user
            ? <p className="muted sp__note">{t("project.asUser", { email: user.email })}</p>
            : <label className="input"><span className="field__l">{t("auth.email")}</span><input name="email" type="email" autoComplete="email" required maxLength="254" /></label>}
        </section>

        <footer className="sp__foot">
          {error && <p className="form-error" role="alert">{error}</p>}
          {user ? (
            <>
              <button type="submit" className="buy buy--big" disabled={sending}>{sending ? t("quote.sending") : t("project.place")}</button>
              <p className="muted sp__note">{t("project.priceFirst")}</p>
            </>
          ) : (
            <>
              <button type="submit" className="buy buy--big">{t("project.continue")}</button>
              <p className="muted sp__note">{t("project.accountWhy")}{" "}
                <button type="button" className="link-btn" onClick={() => { setPrefill(typed()); setPopup("login"); }}>{t("project.haveAccount")}</button>
              </p>
            </>
          )}
        </footer>
      </form>
    </main>
  );
}
