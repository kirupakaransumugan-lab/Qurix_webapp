import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { initQurix3D } from "../lib/qurix3d.js";

const MODES = ["Signature", "Welding", "CNC", "3D Printing"];
const MARQUEE = ["Welding", "CNC Machining", "3D Printing", "Fabrication", "CAD Design", "Machinery Making", "Metal Plating", "Electronics"];

export default function Hero({
  revealed, onReady, className = "",
  title = "Engineering, signed with quality.",
  sub = "Welding · CNC machining · 3D printing — Jaffna",
}) {
  const hero = useRef(null);
  const scene = useRef(null);

  useEffect(() => {
    scene.current = initQurix3D(hero.current, onReady);
    return () => { scene.current.destroy(); scene.current = null; };
  }, [onReady]);

  // Runs after the effect above, so the scene exists by now.
  useEffect(() => { if (revealed) scene.current?.reveal(); }, [revealed]);

  // qurix3d.js adds the canvas and drives the mode buttons' classes itself.
  return (
    <section className={("hero " + className).trim()} id="hero" ref={hero}>
      <div className="hero__fallback" aria-hidden="true">qurix</div>
      <span className="hero__dot" id="heroDot" aria-hidden="true"><b>touch</b></span>

      <div className="hero__head reveal">
        <h1 className="hero__title">{title}</h1>
        <p className="hero__sub">{sub}</p>
      </div>

      <div className="hero__modes" id="heroModes" aria-label="See the word made by each discipline">
        <div className="hero__mode-row">
          {MODES.map((m, i) => (
            <button key={m} type="button" className="mode" data-mode={i}><i>{"0" + i}</i>{m}<span className="mode__bar"><i /></span></button>
          ))}
        </div>
        <p className="hero__mode-cap" id="modeCap" aria-live="polite" />
      </div>

      <div className="hero__strip">
        <Link to="/#reviews" className="hero__friends">187+ Friends <span>4.5★</span></Link>
        <div className="hero__marquee" aria-hidden="true">
          <div className="hero__track">{[...MARQUEE, ...MARQUEE].map((m, i) => <span key={i}>{m}</span>)}</div>
        </div>
      </div>
    </section>
  );
}
