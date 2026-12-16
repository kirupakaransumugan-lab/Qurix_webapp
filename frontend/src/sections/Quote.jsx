import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router";
import ContactFields from "../components/ContactFields.jsx";
import Stepper from "../components/Stepper.jsx";
import { post } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { whatsappLink } from "../lib/contact.js";
import { isModel, useModelCheck } from "../lib/useModelCheck.js";

const TEAM = { ready: "Ready · our team will quote within 24 hours", est: "Quoted by our team within 24 h" };
const SERVICE = {
  "3D Printing": { files: "STL, OBJ, 3MF", ready: TEAM.ready, est: "Price confirmed by our team" },
  CNC: { files: "STEP, IGES, DXF, DWG or a PDF drawing", ...TEAM },
  Welding: { files: "a drawing, sketch or photo (PDF, JPG, PNG)", ...TEAM },
  Design: { files: "a sketch, photo or reference (PDF, JPG, PNG)", ...TEAM },
};
const COLOURS = [["Black", "#151515"], ["White", "#e9e9ee"], ["Grey", "#8a8d94"], ["Gold", "#c9862b"], ["Copper", "#b0603a"], ["Blue", "#3b2fff"]];
const MAX_BYTES = 120 * 1024 * 1024;

function Chips({ label, options, value, onChange }) {
  return (
    <>
      <span className="field__l">{label}</span>
      <div className="chips" role="group" aria-label={label}>
        {options.map((o) => <button key={o} type="button" className={"chip" + (o === value ? " is-on" : "")} aria-pressed={o === value} onClick={() => onChange(o)}>{o}</button>)}
      </div>
    </>
  );
}

const num = (n) => n.toLocaleString("en-LK", { maximumFractionDigits: n < 10 ? 2 : 1 });

function ModelReport({ model }) {
  return (
    <div className="model">
      <dl>
        <div><dt>Size</dt><dd>{model.size_mm.map(num).join(" × ")} mm</dd></div>
        {model.volume_cm3 !== null && <div><dt>Volume</dt><dd>{num(model.volume_cm3)} cm³</dd></div>}
        <div><dt>Fits our printer</dt><dd>{model.fits ? "Yes" : "No"}</dd></div>
      </dl>
      {model.warnings.map((w) => <p key={w} className="model__warn">{w}</p>)}
    </div>
  );
}

export default function Quote() {
  const { user } = useAuth();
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
  const [sent, setSent] = useState(null);   // the code of the saved request

  useEffect(() => { if (Object.hasOwn(SERVICE, asked ?? "")) setService(asked); }, [asked]);

  const s = SERVICE[service];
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
    if (printing && !files.length) return setError("Please add your 3D file first.");
    if (!files.length && !form.get("notes")?.trim()) return setError("Please add a file or describe the job.");
    if (files.length > 5) return setError("Please send 5 files at most.");
    if (tooBig) return setError("A file is over 120 MB. Please compress it.");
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

  const title = !files.length ? "Drag & drop your file" : files.length === 1 ? files[0].name : files.length + " files selected";
  const sub = !files.length ? "or click to browse · " + s.files : tooBig ? "A file is over 120 MB — please compress it" : check.status === "checking" ? "Checking your model…"
    : check.status === "done" ? "Model checked"
    : s.ready;

  return (
    <section className="section quote" id="quote">
      <div className="container quote__grid">
        <div className="quote__copy reveal">
          <span className="label">(05) — Start a project</span>
          <h2>Send a file,<br /><span className="t-grad">get it made.</span></h2>
          <p>Choose a service and upload your file. 3D prints are checked against our 300 × 300 × 400 mm build volume. Every job goes to our team for a quote within 24 hours.</p>
          <ol className="steps-mini">
            <li><b>1</b> Pick a service and upload a file, drawing or photo (up to 120 MB)</li>
            <li><b>2</b> Add the details and your phone number</li>
            <li><b>3</b> We reply with a price. Pay by card, bank transfer or on pickup</li>
          </ol>
        </div>

        <form className="qcard reveal" data-service={service} onSubmit={submit}>
          {sent ? (
            <div className="quote-sent" role="status">
              <h3>Thank you, we have your request.</h3>
              <p>Your quote number is <b>{sent}</b>. Our team will reply within 24 hours.</p>
              <a className="buy buy--big" href={whatsappLink(`Hello Qurix, I sent quote request ${sent} for ${service}.`)} target="_blank" rel="noopener">Tell us on WhatsApp</a>
              {user && <Link to="/account" className="link-arrow">Follow it in your account</Link>}
              <button type="button" className="link-arrow" onClick={() => setSent(null)}>Send another request</button>
            </div>
          ) : (<>
          <div className="field"><Chips label="Service" options={Object.keys(SERVICE)} value={service} onChange={setService} /></div>

          <label className={"drop" + (files.length ? " has-file" : "") + (over ? " is-over" : "")}
            onDragEnter={drag(true)} onDragOver={drag(true)} onDragLeave={drag(false)}
            onDrop={(e) => { drag(false)(e); pick(e.dataTransfer.files); }}>
            <input type="file" accept=".stl,.obj,.3mf,.step,.stp,.iges,.igs,.dxf,.dwg,.pdf,.jpg,.jpeg,.png" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
            <svg viewBox="0 0 24 24"><path d="M12 16V4M7 9l5-5 5 5" /><path d="M4 16v3a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-3" /></svg>
            <strong>{title}</strong>
            <span role="status">{sub}</span>
          </label>

          {check.status === "done" && <ModelReport model={check.model} />}
          {check.status === "error" && <p className="model__warn" role="alert">{check.error} You can still send it to our team.</p>}

          <div className="field print-only"><Chips label="Material" options={["PLA", "PLA+", "ABS+", "PETG", "TPU"]} value={material} onChange={setMaterial} /></div>

          <div className="field print-only">
            <span className="field__l">Colour</span>
            <div className="swatches">
              {COLOURS.map(([name, hex]) => <button key={name} type="button" className={"sw" + (name === colour ? " is-on" : "")} style={{ "--c": hex }} title={name} aria-label={name} aria-pressed={name === colour} onClick={() => setColour(name)} />)}
            </div>
          </div>

          <div className="field other-only">
            <span className="field__l" id="notesLabel">Describe the job</span>
            <textarea className="textarea" name="notes" rows="3" maxLength="2000" placeholder="Material, sizes, quantity, deadline…" aria-labelledby="notesLabel" />
          </div>

          <div className="field field--row">
            <div className="print-only"><Chips label="Quality" options={["Fine 0.2", "Standard 0.4", "Fast 0.8"]} value={quality} onChange={setQuality} /></div>
            <div>
              <span className="field__l">Quantity</span>
              <Stepper value={copies} onChange={setCopies} />
            </div>
          </div>

          <label className="toggle print-only"><input type="checkbox" name="finishing" value="true" defaultChecked /><span /> Free sanding &amp; shining</label>

          <ContactFields />
          {error && <p className="form-error" role="alert">{error}</p>}

          <div className="qcard__foot">
            <div><span className="qcard__est-l">Estimate</span><span className="qcard__est">{s.est}</span></div>
            <button className="btn btn--grad" type="submit" disabled={sending}>{sending ? "Sending…" : "Send request"}</button>
          </div>
          </>)}
        </form>
      </div>
    </section>
  );
}
