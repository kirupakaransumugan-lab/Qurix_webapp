import { useLang } from "../lib/lang.jsx";

const PERCENT = [10, 15, 20];

export default function Discounts() {
  const { t } = useLang();
  return (
    <section className="section" id="discounts">
      <div className="container">
        <header className="sec-head reveal"><span className="label">{t("discounts.label")}</span><h2>{t("discounts.h2a")}<span className="t-grad">{t("discounts.h2b")}</span></h2></header>
        <div className="tiers">
          {t("discounts.tiers").map(([name, orders], i) => <article key={i} className={"tier reveal" + (i === 1 ? " tier--hot" : "")}><span className="tier__n">{name}</span><b>{PERCENT[i]}<small>%</small></b><p>{orders}</p></article>)}
        </div>
        <p className="note">{t("discounts.note")}</p>
      </div>
    </section>
  );
}
