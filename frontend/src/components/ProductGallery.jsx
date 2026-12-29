import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../lib/lang.jsx";

// Everything the server lists for a product: photos (main one first), then videos
export const galleryOf = (p) => [
  ...(p?.photos ?? (p?.imageUrl ? [p.imageUrl] : [])).map((url) => ({ type: "photo", url })),
  ...(p?.videos ?? []).map((url) => ({ type: "video", url })),
];

// A full-screen viewer for a product's photos and videos. Esc or a click outside closes it; arrows move.
export default function ProductGallery({ product, onClose, start = 0 }) {
  const { t } = useLang();
  const items = galleryOf(product);
  const [at, setAt] = useState(start);
  const touch = useRef(null);
  const close = useRef(null);
  const move = (step) => setAt((i) => (i + step + items.length) % items.length);

  useEffect(() => {
    const before = document.activeElement;
    close.current?.focus();
    const keys = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight") move(1);
      if (e.key === "ArrowLeft") move(-1);
    };
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";   // the page behind doesn't scroll
    window.addEventListener("keydown", keys);
    return () => { window.removeEventListener("keydown", keys); document.body.style.overflow = overflow; before?.focus?.(); };
  }, []);   // eslint-disable-line react-hooks/exhaustive-deps

  if (!items.length) return null;
  const item = items[at];
  const label = (it, i) => it.type === "photo" ? t("gallery.photo", { n: i + 1 }) : t("gallery.video", { n: i + 1 - (product.photos?.length ?? 0) });
  return createPortal(
    <div className="gal" role="dialog" aria-modal="true" aria-label={product.name} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <button ref={close} type="button" className="gal__x" aria-label={t("gallery.close")} onClick={onClose}>×</button>
      <div className="gal__stage"
        onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
        onTouchEnd={(e) => { const dx = e.changedTouches[0].clientX - (touch.current ?? 0); if (items.length > 1 && Math.abs(dx) > 45) move(dx < 0 ? 1 : -1); touch.current = null; }}>
        {item.type === "photo"
          ? <img src={item.url} alt={`${product.name} · ${label(item, at)}`} />
          : <video key={item.url} src={item.url} controls playsInline preload="metadata" aria-label={`${product.name} · ${label(item, at)}`} />}
        {items.length > 1 && <>
          <button type="button" className="gal__nav gal__nav--prev" aria-label={t("gallery.prev")} onClick={() => move(-1)}>‹</button>
          <button type="button" className="gal__nav gal__nav--next" aria-label={t("gallery.next")} onClick={() => move(1)}>›</button>
        </>}
      </div>
      <p className="gal__name">{product.name} <small>{at + 1} / {items.length}</small></p>
      {items.length > 1 && (
        <div className="gal__thumbs">
          {items.map((it, i) => (
            <button key={it.url} type="button" aria-label={label(it, i)} aria-current={i === at} onClick={() => setAt(i)}>
              {it.type === "photo" ? <img src={it.url} alt="" loading="lazy" /> : <><video src={it.url} muted preload="metadata" /><span className="gal__play" aria-hidden="true">▶</span></>}
            </button>
          ))}
        </div>
      )}
    </div>,
    document.body,
  );
}
