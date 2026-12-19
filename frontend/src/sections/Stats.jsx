import { useLang } from "../lib/lang.jsx";

export default function Stats() {
  const { t } = useLang();
  return (
    <section className="stats">
      <div className="container stats__grid">
        <div className="stat reveal"><b>4.5<small>★</small></b><span>{t("stats.rating")}</span></div>
        <div className="stat reveal"><b data-count="187">187</b><span>{t("stats.reviews")}</span></div>
        <div className="stat reveal"><b>24/7</b><span>{t("stats.farm")}</span></div>
        <div className="stat reveal"><b data-count="3">3</b><span>{t("stats.langs")}</span></div>
      </div>
    </section>
  );
}
