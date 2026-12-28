import { Link, useLocation } from "react-router";
import { EMAIL, PHONE, WHATSAPP_URL } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";

export default function Footer() {
  const { t } = useLang();
  const onDashboard = useLocation().pathname.startsWith("/account");
  return (
    <footer className="footer" id="contact">
    <div className="container footer__grid">
      <div>
        <Link to="/#top" className="brand">qurix<sup>®</sup></Link>
        <p className="footer__q">{t("brand.sign")}</p>
        <p className="muted">Qurix Designers And Makers<br/>{t("footer.about")}</p>
      </div>
      <div><h4>{t("footer.services")}</h4><Link to="/#capabilities">{t("footer.weld")}</Link><Link to="/#capabilities">{t("footer.cnc")}</Link><Link to="/#capabilities">{t("footer.print")}</Link><Link to="/#services">{t("footer.design")}</Link></div>
      <div><h4>{t("footer.company")}</h4><Link to="/#process">{t("nav.process")}</Link><Link to="/shop">Q Store</Link><Link to="/#about">{t("nav.about")}</Link><Link to="/#faq">{t("nav.faq")}</Link></div>
      <div><h4>{t("footer.talk")}</h4><p className="muted">{t("footer.langs")}<br/>{t("footer.hours")}</p><a href={WHATSAPP_URL} target="_blank" rel="noopener">{PHONE}</a><a href={"mailto:" + EMAIL}>{EMAIL}</a><a href={WHATSAPP_URL} target="_blank" rel="noopener" className="btn btn--grad btn--sm">{t("footer.whatsapp")}</a></div>
    </div>
    {!onDashboard && <div className="footer__word" aria-hidden="true">qurix</div>}
    <div className="container footer__bottom"><span>© 2026 Qurix Designers And Makers</span><span className="footer__legal"><Link to="/privacy">{t("pages.privacy")}</Link><Link to="/terms">{t("pages.terms")}</Link><Link to="/refund-policy">{t("pages.refund")}</Link></span><span>{t("brand.place")}</span></div>
  </footer>
  );
}
