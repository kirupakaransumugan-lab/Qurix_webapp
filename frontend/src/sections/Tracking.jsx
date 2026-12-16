export default function Tracking() {
  return (
    <section className="section track">
      <div className="container">
        <header className="sec-head reveal"><span className="label">(07) — Track every order</span><h2>From file to <span className="t-grad">your door.</span></h2></header>
        <ol className="timeline reveal">
          <li className="done"><span className="dot"></span><b>Received</b><small>File checked</small></li>
          <li className="done"><span className="dot"></span><b>Reviewed</b><small>Price confirmed</small></li>
          <li className="now"><span className="dot"></span><b>In production</b><small>Weld · cut · print</small></li>
          <li><span className="dot"></span><b>Finishing</b><small>Sand · paint · plate</small></li>
          <li><span className="dot"></span><b>Ready / Shipped</b><small>Pickup or courier</small></li>
          <li><span className="dot"></span><b>Delivered</b><small>Rate your job</small></li>
        </ol>
      </div>
    </section>
  );
}
