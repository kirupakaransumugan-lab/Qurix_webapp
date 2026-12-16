import { useEffect, useRef, useState } from "react";
import { Link } from "react-router";
import { reducedMotion } from "../lib/motion.js";

const WORDS = "Qurix is an engineering workshop in Jaffna. We cut, weld, machine and print — turning a sketch, a broken part or a CAD file into something solid, finished and built to last.".split(" ");

export default function Intro() {
  const text = useRef(null);
  const [split] = useState(() => !reducedMotion());
  const [lit, setLit] = useState(0);

  // Words light up as the paragraph scrolls through the viewport
  useEffect(() => {
    if (!split) return;
    const update = () => {
      const r = text.current.getBoundingClientRect();
      const p = (innerHeight * 0.85 - r.top) / (r.height + innerHeight * 0.35);
      setLit(Math.round(Math.max(0, Math.min(1, p)) * WORDS.length));
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, [split]);

  return (
    <section className="intro" id="about">
      <img className="intro__bg" src="/media/workshop-bg.webp" alt="" width="1774" height="887" loading="lazy" decoding="async" />
      <div className="container">
        <span className="label">(01) — The workshop</span>
        <p className={"intro__text" + (split ? " is-split" : "")} ref={text}>
          {split ? WORDS.map((w, i) => <span key={i} className={i < lit ? "on" : undefined}>{w + " "}</span>) : WORDS.join(" ")}
        </p>
        <div className="intro__foot">
          <Link to="/#capabilities" className="btn btn--grad magnetic">Explore capabilities <svg viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6" /></svg></Link>
          <span className="intro__sign">“Quality is our sign”</span>
        </div>
      </div>
    </section>
  );
}
