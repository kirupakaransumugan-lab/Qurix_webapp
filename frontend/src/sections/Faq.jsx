import { Link } from "react-router";

// Every answer repeats something already said elsewhere on this site. Keep them in step.
const FAQ = [
  ["What can Qurix make?", "We weld and fabricate, machine parts on CNC, and 3D print. We also do CAD design, finishing, metal plating, electronics and custom machinery."],
  ["I don't have a 3D file. Can you still help?", "Yes. Send a sketch, a photo, the broken part or a voice note with sizes, and we can model it for you."],
  ["Which files can I send?", "For 3D printing: STL, OBJ or 3MF. For CNC: STEP, IGES, DXF, DWG or a PDF drawing. For welding and design, a drawing, sketch or photo is enough. Files can be up to 120 MB."],
  ["How big can you 3D print, and in which materials?", "Up to 300 × 300 × 400 mm in one piece, in PLA, PLA+, ABS+, PETG or TPU."],
  ["How long does a quote take?", "Our team replies to CNC, welding and design jobs within 24 hours."],
  ["How do I pay?", "By card, by bank transfer, or when you pick up your order."],
  ["How do I get my order?", "Pick it up in Jaffna, or we send it by courier anywhere in Sri Lanka."],
  ["Do you give discounts?", "Yes: 10% on orders 1–10, 15% on orders 11–20, and 20% from order 21. It applies to prints and products, not shipping."],
  ["Which languages do you speak?", "Tamil, English and Sinhala. We're available 8 AM – 8 PM, every day."],
];

export default function Faq() {
  return (
    <section className="section" id="faq">
      <div className="container faq">
        <header className="reveal">
          <span className="label">(11) — FAQ</span>
          <h2>Good to know <span className="t-grad">before you start.</span></h2>
          <Link to="/shop" className="btn btn--grad magnetic">Start a project</Link>
        </header>
        <div className="faq__list reveal">
          {FAQ.map(([q, a]) => <details key={q} name="faq"><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
