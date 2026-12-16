import { Link } from "react-router";
import { WHATSAPP_URL } from "../lib/contact.js";

export default function CtaBand() {
  return (
    <section className="section">
      <div className="container">
        <div className="band reveal">
          <p className="band__q">“Quality is our sign”</p>
          <h2>Have a part to make?<br/>Let's build it.</h2>
          <div className="hero__ctas"><Link to="/shop" className="btn btn--light magnetic">Start a project</Link><a href={WHATSAPP_URL} target="_blank" rel="noopener" className="btn btn--ghost-light">Chat on WhatsApp</a></div>
        </div>
      </div>
    </section>
  );
}
