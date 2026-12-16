export default function Reviews() {
  return (
    <section className="section" id="reviews">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">(10) — Testimonials</span><h2>Trusted by <span className="t-grad">hundreds.</span></h2></div>
          <div className="rating"><b>4.5</b><div><span className="stars">★★★★★</span><small>187 Google reviews</small></div></div>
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
