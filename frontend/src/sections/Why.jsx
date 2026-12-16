import { Link } from "react-router";

export default function Why() {
  return (
    <section className="section why">
      <div className="container why__grid">
        <div className="why__big reveal">
          <span className="label">(09) — Why Qurix</span>
          <h2>Made with care,<br/><span className="t-grad">signed with quality.</span></h2>
          <Link to="/shop" className="btn btn--grad magnetic" id="design">Start a project</Link>
        </div>
        <ul className="why__list">
          <li className="reveal"><b>One workshop, every process</b><span>Weld, machine, print and finish without switching suppliers.</span></li>
          <li className="reveal"><b>Any starting point</b><span>A sketch, a broken part or a voice note with sizes is enough.</span></li>
          <li className="reveal"><b>Checked before it leaves</b><span>We review files and inspect every job before delivery.</span></li>
          <li className="reveal"><b>24/7 printing</b><span>Round-the-clock printers keep deadlines on track.</span></li>
          <li className="reveal"><b>Trilingual support</b><span>Talk to us in Tamil, English or Sinhala.</span></li>
          <li className="reveal"><b>Electronics inside</b><span>Lights, sensors and controls built into what we make.</span></li>
        </ul>
      </div>
    </section>
  );
}
