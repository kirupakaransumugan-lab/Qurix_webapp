import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";

// The questions and answers are in i18n/strings.js (faq.list).
export default function Faq() {
  const { t } = useLang();
  return (
    <section className="section" id="faq">
      <div className="container faq">
        <header className="reveal">
          <span className="label">{t("faq.label")}</span>
          <h2>{t("faq.h2a")}<span className="t-grad">{t("faq.h2b")}</span></h2>
          <Link to="/start-project" className="btn btn--grad magnetic">{t("common.startProject")}</Link>
        </header>
        <div className="faq__list reveal">
          {t("faq.list").map(([q, a], i) => <details key={i} name="faq"><summary>{q}</summary><p>{a}</p></details>)}
        </div>
      </div>
    </section>
  );
}
