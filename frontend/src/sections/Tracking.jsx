import { useLang } from "../lib/lang.jsx";

const STATES = ["done", "done", "now", "", "", ""];   // an example order, part way through

export default function Tracking() {
  const { t } = useLang();
  return (
    <section className="section track">
      <div className="container">
        <header className="sec-head reveal"><span className="label">{t("tracking.label")}</span><h2>{t("tracking.h2a")}<span className="t-grad">{t("tracking.h2b")}</span></h2></header>
        <ol className="timeline reveal">
          {t("tracking.steps").map(([title, sub], i) => <li key={i} className={STATES[i] || undefined}><span className="dot"></span><b>{title}</b><small>{sub}</small></li>)}
        </ol>
      </div>
    </section>
  );
}
