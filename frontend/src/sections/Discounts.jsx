export default function Discounts() {
  return (
    <section className="section" id="discounts">
      <div className="container">
        <header className="sec-head reveal"><span className="label">(08) — Loyalty</span><h2>The more you make, <span className="t-grad">the less you pay.</span></h2></header>
        <div className="tiers">
          <article className="tier reveal"><span className="tier__n">New customer</span><b>10<small>%</small></b><p>Orders 1 – 10</p></article>
          <article className="tier tier--hot reveal"><span className="tier__n">Regular customer</span><b>15<small>%</small></b><p>Orders 11 – 20</p></article>
          <article className="tier reveal"><span className="tier__n">Permanent customer</span><b>20<small>%</small></b><p>Order 21 and above</p></article>
        </div>
        <p className="note">Applied automatically to prints and products, not shipping.</p>
      </div>
    </section>
  );
}
