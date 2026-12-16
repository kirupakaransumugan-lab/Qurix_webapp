import { useEffect, useRef } from "react";

export default function Progress() {
  const el = useRef(null);
  useEffect(() => {
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      el.current.style.transform = `scaleX(${max > 0 ? scrollY / max : 0})`;
    };
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    update();
    return () => { window.removeEventListener("scroll", update); window.removeEventListener("resize", update); };
  }, []);
  return <div className="progress" id="progress" aria-hidden="true" ref={el} />;
}
