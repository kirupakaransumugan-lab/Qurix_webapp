import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";

export default function Why() {
  const { t } = useLang();
  return (
    <section className="section why">
      <div className="container why__grid">
        <div className="why__big reveal">
          <span className="label">{t("why.label")}</span>
          <h2>{t("why.h2a")}<br/><span className="t-grad">{t("why.h2b")}</span></h2>
          <Link to="/start-project" className="btn btn--grad magnetic" id="design">{t("common.startProject")}</Link>
        </div>
        <ul className="why__list">
          {t("why.list").map(([title, text], i) => <li key={i} className="reveal"><b>{title}</b><span>{text}</span></li>)}
        </ul>
      </div>
    </section>
  );
}
