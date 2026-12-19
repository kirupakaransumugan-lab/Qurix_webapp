import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";

const LINKS = ["/#quote", "/#quote", "/#quote", "/#quote", "/#quote", "/shop"];

export default function Build() {
  const { t } = useLang();
  return (
    <section className="section build">
      <div className="container">
        <header className="sec-head reveal"><span className="label">{t("build.label")}</span><h2>{t("build.h2a")}<br/>{t("build.h2b")}<span className="t-grad">{t("build.h2c")}</span></h2></header>
        <ul className="build__list">
          {t("build.list").map(([what, how], i) => <li key={i} className="reveal"><Link to={LINKS[i]}><span>{what}</span><em>{how}</em></Link></li>)}
        </ul>
      </div>
    </section>
  );
}
