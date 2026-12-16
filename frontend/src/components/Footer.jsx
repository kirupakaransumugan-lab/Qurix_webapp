import { Link, useLocation } from "react-router";
import { EMAIL, PHONE, WHATSAPP_URL } from "../lib/contact.js";

export default function Footer() {
  const onDashboard = useLocation().pathname.startsWith("/account");
  return (
    <footer className="footer" id="contact">
    <div className="container footer__grid">
      <div>
        <Link to="/#top" className="brand">qurix<sup>®</sup></Link>
        <p className="footer__q">Quality is our sign</p>
        <p className="muted">Qurix Designers And Makers<br/>Engineering workshop · Jaffna, Sri Lanka</p>
      </div>
      <div><h4>Services</h4><Link to="/#capabilities">Welding &amp; fabrication</Link><Link to="/#capabilities">CNC machining</Link><Link to="/#capabilities">3D printing</Link><Link to="/#services">Design &amp; finishing</Link></div>
      <div><h4>Company</h4><Link to="/#process">Process</Link><Link to="/shop">Q Store</Link><Link to="/#about">About us</Link><Link to="/#faq">FAQ</Link></div>
      <div><h4>Talk to us</h4><p className="muted">Chat in English, தமிழ் &amp; සිංහල<br/>8 AM – 8 PM, every day</p><a href={WHATSAPP_URL} target="_blank" rel="noopener">{PHONE}</a><a href={"mailto:" + EMAIL}>{EMAIL}</a><a href={WHATSAPP_URL} target="_blank" rel="noopener" className="btn btn--grad btn--sm">WhatsApp us</a></div>
    </div>
    {!onDashboard && <div className="footer__word" aria-hidden="true">qurix</div>}
    <div className="container footer__bottom"><span>© 2026 Qurix Designers And Makers</span><span>Jaffna, Sri Lanka</span></div>
  </footer>
  );
}
