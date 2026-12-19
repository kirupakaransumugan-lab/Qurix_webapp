import { useLang } from "../lib/lang.jsx";

export default function Process() {
  const { t } = useLang();
  return (
    <section className="section process" id="process">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">{t("process.label")}</span><h2>{t("process.h2a")}<br/><span className="t-grad">{t("process.h2b")}</span></h2></div>
          <p className="sec-head__aside">{t("process.aside")}</p>
        </header>
        <ol className="steps">
          {t("process.steps").map(([title, text], i) => <li key={i} className="reveal"><span>0{i + 1}</span><h4>{title}</h4><p>{text}</p></li>)}
        </ol>
      </div>
    </section>
  );
}
