import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import ContactFields from "../components/ContactFields.jsx";
import Stepper from "../components/Stepper.jsx";
import { get, post } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { whatsappLink } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";
import { isModel, useModelCheck } from "../lib/useModelCheck.js";

// The keys and names here are what the server saves (backend/app/validation.py). Only their labels are translated.
export const SERVICES = ["3D Printing", "CNC", "Welding", "Design"];
export const COLOURS = [["Black", "#151515"], ["White", "#e9e9ee"], ["Grey", "#8a8d94"], ["Gold", "#c9862b"], ["Copper", "#b0603a"], ["Blue", "#3b2fff"]];
export const MAX_BYTES = 120 * 1024 * 1024;
export const FILE_ACCEPT = ".stl,.obj,.3mf,.step,.stp,.iges,.igs,.dxf,.dwg,.pdf,.jpg,.jpeg,.png";

export function Chips({ label, options, value, onChange, labelOf = (o) => o }) {
  return (
    <>
      <span className="field__l">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map((o) => <button key={o} type="button" className={"chip" + (o === value ? " is-on" : "")} aria-pressed={o === value} onClick={() => onChange(o)}>{labelOf(o)}</button>)}
      </div>
    </>
  );
}

const num = (n) => n.toLocaleString("en-LK", { maximumFractionDigits: n < 10 ? 2 : 1 });

export function ModelReport({ model }) {
  const { t } = useLang();
  return (
    <div className="model">
      <dl>
        <div><dt>{t("quote.size")}</dt><dd>{model.size_mm.map(num).join(" × ")} mm</dd></div>
        {model.volume_cm3 !== null && <div><dt>{t("quote.volume")}</dt><dd>{num(model.volume_cm3)} cm³</dd></div>}
        <div><dt>{t("quote.fits")}</dt><dd>{t(model.fits ? "common.yes" : "common.no")}</dd></div>
      </dl>
      {model.warnings.map((w) => <p key={w} className="model__warn">{w}</p>)}
    </div>
  );
}

export default function Quote() {
  const { user } = useAuth();
  const { t } = useLang();
  const [params] = useSearchParams();
  const asked = params.get("service");            // set by links like "Quote a welding job"
  const [service, setService] = useState("3D Printing");
  const [files, setFiles] = useState([]);
  const [over, setOver] = useState(false);
  const [material, setMaterial] = useState("PLA");
  const [colour, setColour] = useState("Black");
  const [quality, setQuality] = useState("Standard 0.4");
  const [copies, setCopies] = useState(1);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [offered, setOffered] = useState(SERVICES);   // services can be turned off in the admin panel
  const [sent, setSent] = useState(null);   // the code of the saved request

  useEffect(() => { if (SERVICES.includes(asked)) setService(asked); }, [asked]);

  useEffect(() => {
    get("/api/services").then(({ services }) => setOffered(SERVICES.filter((k) => services.includes(k))), () => {});   // if this fails, show them all
  }, []);
  useEffect(() => { if (offered.length && !offered.includes(service)) setService(offered[0]); }, [offered, service]);

  const printing = service === "3D Printing";
  const tooBig = files.some((f) => f.size > MAX_BYTES);
  // Only a single 3D file is measured; anything else goes to the team as it is
  const check = useModelCheck(printing && files.length === 1 && !tooBig && isModel(files[0]) ? files[0] : null);
  const pick = (list) => { if (list.length) setFiles([...list]); };
  const drag = (isOver) => (e) => { e.preventDefault(); setOver(isOver); };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const form = new FormData(e.currentTarget);   // name, phone, notes and finishing
    if (printing && !files.length) return setError(t("quote.needModel"));
    if (!files.length && !form.get("notes")?.trim()) return setError(t("quote.needSomething"));
    if (files.length > 5) return setError(t("quote.tooMany"));
    if (tooBig) return setError(t("quote.tooBig"));
    for (const [k, v] of Object.entries({ service, quantity: copies, ...(printing && { material, colour, quality }) })) form.set(k, v);
    files.forEach((f) => form.append("files", f));
    setSending(true);
    setError("");
    try {
      setSent((await post("/api/quotes", form)).code);
      setFiles([]);
    } catch (err) {
      setError(err.message);
    } finally {
      setSending(false);
    }
  };

  const title = !files.length ? t("quote.dropTitle") : files.length === 1 ? files[0].name : t("quote.filesPicked", { n: files.length });
  const sub = !files.length ? t("quote.browse", { files: t("quote.files")[service] }) : tooBig ? t("quote.fileTooBig") : check.status === "checking" ? t("quote.checking")
    : check.status === "done" ? t("quote.checked")
    : t("quote.ready");
  const serviceName = (k) => t("quote.services")[k] ?? k;

  return (
    <section className="section quote" id="quote">
      <div className="container quote__grid">
        <div className="quote__copy reveal">
          <span className="label">{t("quote.label")}</span>
          <h2>{t("quote.h2a")}<br /><span className="t-grad">{t("quote.h2b")}</span></h2>
          <p>{t("quote.intro")}</p>
          <ol className="steps-mini">
            {t("quote.steps").map((step, i) => <li key={i}><b>{i + 1}</b> {step}</li>)}
          </ol>
        </div>

        <form className="qcard reveal" data-service={service} onSubmit={submit}>
          {sent ? (
            <div className="quote-sent" role="status">
              <h3>{t("quote.thanks")}</h3>
              <p>{t("quote.yourCode")} <b>{sent}</b>. {t("quote.reply")}</p>
              <a className="buy buy--big" href={whatsappLink(`Hello Qurix, I sent quote request ${sent} for ${service}.`)} target="_blank" rel="noopener">{t("quote.tellWhatsapp")}</a>
              {user && <Link to="/account" className="link-arrow">{t("common.followInAccount")}</Link>}
              <button type="button" className="link-arrow" onClick={() => setSent(null)}>{t("quote.another")}</button>
            </div>
          ) : (<>
          <div className="field"><Chips label={t("quote.service")} options={offered} value={service} onChange={setService} labelOf={serviceName} /></div>

          <label className={"drop" + (files.length ? " has-file" : "") + (over ? " is-over" : "")}
            onDragEnter={drag(true)} onDragOver={drag(true)} onDragLeave={drag(false)}
            onDrop={(e) => { drag(false)(e); pick(e.dataTransfer.files); }}>
            <input type="file" accept={FILE_ACCEPT} multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
            <svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
            <strong>{title}</strong>
            <span role="status">{sub}</span>
          </label>

          {check.status === "done" && <ModelReport model={check.model} />}
          {check.status === "error" && <p className="model__warn" role="alert">{check.error} {t("quote.stillSend")}</p>}

          <div className="field print-only"><Chips label={t("quote.material")} options={["PLA", "PLA+", "ABS+", "PETG", "TPU"]} value={material} onChange={setMaterial} /></div>

          <div className="field print-only">
            <span className="field__l">{t("quote.colour")}</span>
            <div className="swatches">
              {COLOURS.map(([name, hex]) => <button key={name} type="button" className={"sw" + (name === colour ? " is-on" : "")} style={{ "--c": hex }} title={t("quote.colours")[name]} aria-label={t("quote.colours")[name]} aria-pressed={name === colour} onClick={() => setColour(name)} />)}
            </div>
          </div>

          <div className="field other-only">
            <span className="field__l" id="notesLabel">{t("quote.describe")}</span>
            <textarea className="textarea" name="notes" rows="3" maxLength="2000" placeholder={t("quote.describeHint")} aria-labelledby="notesLabel" />
          </div>

          <div className="field field--row">
            <div className="print-only"><Chips label={t("quote.quality")} options={["Fine 0.2", "Standard 0.4", "Fast 0.8"]} value={quality} onChange={setQuality} labelOf={(q) => t("quote.qualities")[q]} /></div>
            <div>
              <span className="field__l">{t("common.quantity")}</span>
              <Stepper value={copies} onChange={setCopies} />
            </div>
          </div>

          <label className="toggle print-only"><input type="checkbox" name="finishing" value="true" defaultChecked /><span /> {t("quote.finishing")}</label>

          <ContactFields />
          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="qcard__foot">
            <div><span className="qcard__est-l">{t("quote.estimate")}</span><span className="qcard__est">{t(printing ? "quote.estPrint" : "quote.estTeam")}</span></div>
            <button className="btn btn--grad" type="submit" disabled={sending}>{sending ? t("quote.sending") : t("quote.send")}</button>
          </div>
          </>)}
        </form>
      </div>
    </section>
  );
}
