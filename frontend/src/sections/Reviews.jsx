import { useLang } from "../lib/lang.jsx";

// The reviews are customers' own words, so they stay as they wrote them.
export default function Reviews() {
  const { t } = useLang();
  return (
    <section className="section" id="reviews">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">{t("reviews.label")}</span><h2>{t("reviews.h2a")}<span className="t-grad">{t("reviews.h2b")}</span></h2></div>
          <div className="rating"><b>4.5</b><div><span className="stars">★★★★★</span><small>{t("reviews.count")}</small></div></div>
        </header>
        <div className="reviews">
          <figure className="rev reveal"><blockquote>“Qurix's products have been incredibly helpful for our special needs community. Their designs are thoughtful and make a real difference.”</blockquote><figcaption>Mr. K. Jerin</figcaption></figure>
          <figure className="rev reveal"><blockquote>“Affordable pricing without compromising on quality. We received excellent value and will definitely use their services again.”</blockquote><figcaption>Mr. N. Nilavalakan</figcaption></figure>
          <figure className="rev reveal"><blockquote>“We needed a custom 3D design for a unique project, and Qurix delivered exactly what we envisioned.”</blockquote><figcaption>Dr. Sofia</figcaption></figure>
        </div>
      </div>
    </section>
  );
}
