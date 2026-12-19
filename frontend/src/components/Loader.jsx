import { useEffect, useRef, useState } from "react";
import { useLang } from "../lib/lang.jsx";

const MIN_MS = 3000, MAX_MS = 12000;

// Plays the printing video, then reveals the site once the video and the 3D hero are both ready.
export default function Loader({ heroReady, onDone }) {
  const { t } = useLang();
  const video = useRef(null);
  const ready = useRef(false);
  const doneRef = useRef(onDone);
  const [pct, setPct] = useState(0);
  const [closing, setClosing] = useState(false);
  const [hidden, setHidden] = useState(false);
  ready.current = heroReady;
  doneRef.current = onDone;

  useEffect(() => {
    document.body.classList.add("is-loading");
    return () => document.body.classList.remove("is-loading");
  }, []);

  useEffect(() => {
    const v = video.current, start = Date.now();
    let raf, videoDone = false, dead = false;
    const end = () => { videoDone = true; };
    v.addEventListener("ended", end);
    v.addEventListener("error", end, true);           // <source> errors don't bubble, so capture them
    v.muted = true;                                   // autoplay is only allowed when muted
    v.play()?.catch(() => { if (!dead) videoDone = true; });

    (function tick() {
      const elapsed = Date.now() - start;
      if (elapsed > MAX_MS || (ready.current && videoDone && elapsed >= MIN_MS)) { setClosing(true); return; }
      const played = v.duration ? v.currentTime / v.duration : elapsed / 10000;
      setPct(Math.min(100, Math.round(played * 90 + (ready.current ? 10 : 0))));
      raf = requestAnimationFrame(tick);
    })();
    return () => {
      dead = true;
      cancelAnimationFrame(raf);
      v.removeEventListener("ended", end);
      v.removeEventListener("error", end, true);
    };
  }, []);

  useEffect(() => {
    if (!closing) return;
    const t = setTimeout(() => {
      setHidden(true);
      document.body.classList.remove("is-loading");
      video.current?.pause();
      doneRef.current();
    }, 350);
    return () => clearTimeout(t);
  }, [closing]);

  const shown = closing ? 100 : pct;
  return (
    <div className={"loader" + (hidden ? " is-done" : "")} id="loader">
      <video className="loader__video" ref={video} autoPlay muted playsInline preload="auto" poster="/media/loading-poster.jpg">
        <source src="/media/loading-print.mp4" type="video/mp4" />
      </video>
      <div className="loader__shade" />
      <div className="loader__content">
        <div className="brand brand--lg">qurix<sup>®</sup></div>
        <p className="loader__quote">{t("brand.sign")}</p>
        <div className="loader__bar"><span style={{ width: shown + "%" }} /></div>
        <p className="loader__status">{t("loader.status")} <b>{shown}%</b></p>
      </div>
      <button className="loader__skip" type="button" onClick={() => setClosing(true)}>{t("loader.skip")}</button>
    </div>
  );
}
