import { Link } from "react-router";
import { WHATSAPP_URL } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";

export default function CtaBand() {
  const { t } = useLang();
  return (
    <section className="section">
      <div className="container">
        <div className="band reveal">
          <p className="band__q">{t("brand.signQuoted")}</p>
          <h2>{t("cta.h2a")}<br/>{t("cta.h2b")}</h2>
          <div className="hero__ctas"><Link to="/start-project" className="btn btn--light magnetic">{t("common.startProject")}</Link><a href={WHATSAPP_URL} target="_blank" rel="noopener" className="btn btn--ghost-light">{t("cta.whatsapp")}</a></div>
        </div>
      </div>
    </section>
  );
}
