import { Link } from "react-router";

export default function Build() {
  return (
    <section className="section build">
      <div className="container">
        <header className="sec-head reveal"><span className="label">(03) — What we build</span><h2>From a single bracket<br/>to a <span className="t-grad">whole machine.</span></h2></header>
        <ul className="build__list">
          <li className="reveal"><Link to="/#quote"><span>Replacement &amp; spare parts</span><em>CNC · Print</em></Link></li>
          <li className="reveal"><Link to="/#quote"><span>Prototypes</span><em>Print · CNC · Design</em></Link></li>
          <li className="reveal"><Link to="/#quote"><span>Jigs &amp; fixtures</span><em>Print · CNC</em></Link></li>
          <li className="reveal"><Link to="/#quote"><span>Gates, frames &amp; structures</span><em>Welding</em></Link></li>
          <li className="reveal"><Link to="/#quote"><span>Machines &amp; mechanisms</span><em>Welding · CNC · Electronics</em></Link></li>
          <li className="reveal"><Link to="/shop"><span>Trophies, gifts &amp; signage</span><em>Print · Plating</em></Link></li>
        </ul>
      </div>
    </section>
  );
}
