import { useEffect, useRef, useState } from "react";
import { reducedMotion } from "../lib/motion.js";

// A silent looping video that covers the line drawing. If the file isn't there, the drawing stays.
export default function CapVideo({ src }) {
  const video = useRef(null);
  const [near, setNear] = useState(false);     // download only when the visitor gets close
  const [ready, setReady] = useState(false);
  const [still] = useState(reducedMotion);     // less motion wanted: show the first frame only

  useEffect(() => {
    const el = video.current;
    const loader = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setNear(true); loader.disconnect(); } }, { rootMargin: "400px" });
    const player = new IntersectionObserver(([e]) => { if (e.isIntersecting && !still) el.play().catch(() => {}); else el.pause(); }, { threshold: 0.2 });
    loader.observe(el);
    if (ready) player.observe(el);
    return () => { loader.disconnect(); player.disconnect(); };
  }, [ready, still]);

  return <video ref={video} className={"cap__video" + (ready ? " is-ready" : "")} src={near ? src : undefined} muted loop playsInline preload="auto" aria-hidden="true" onLoadedData={() => setReady(true)} />;
}
