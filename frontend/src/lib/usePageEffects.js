import { useEffect } from "react";
import { reducedMotion } from "./motion.js";

// Scroll reveals, count-up stats and magnetic buttons for everything inside `ref`.
// Safe to add classes by hand here: these elements have a fixed className, so React never rewrites it.
export function usePageEffects(ref, revealed) {
  useEffect(() => {
    if (!revealed) return;
    const io = new IntersectionObserver((entries) => {
      entries.forEach((en) => {
        if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    ref.current.querySelectorAll(".reveal").forEach((el, i) => {
      el.style.transitionDelay = (i % 4) * 80 + "ms";
      io.observe(el);
    });
    return () => io.disconnect();
  }, [ref, revealed]);

  useEffect(() => {
    if (reducedMotion()) return;
    const ac = new AbortController();
    let dead = false;

    const counters = new IntersectionObserver((entries) => {
      entries.forEach((e) => {
        if (!e.isIntersecting) return;
        counters.unobserve(e.target);
        const el = e.target, end = +el.dataset.count, t0 = performance.now();
        (function step(now) {
          const k = dead ? 1 : Math.min(1, (now - t0) / 1400);
          el.textContent = Math.round(end * (1 - Math.pow(1 - k, 3)));
          if (k < 1) requestAnimationFrame(step);
        })(t0);
      });
    }, { threshold: 0.6 });
    ref.current.querySelectorAll("[data-count]").forEach((el) => counters.observe(el));

    if (window.matchMedia("(hover: hover)").matches) {
      ref.current.querySelectorAll(".magnetic").forEach((b) => {
        b.addEventListener("pointermove", (e) => {
          const r = b.getBoundingClientRect();
          b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * 0.25}px,${(e.clientY - r.top - r.height / 2) * 0.35}px)`;
        }, { signal: ac.signal });
        b.addEventListener("pointerleave", () => { b.style.transform = ""; }, { signal: ac.signal });
      });
    }
    return () => { dead = true; counters.disconnect(); ac.abort(); };
  }, [ref]);
}
