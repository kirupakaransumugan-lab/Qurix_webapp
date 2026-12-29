import { useEffect, useRef, useState } from "react";
import { useCart } from "../lib/cart.jsx";
import { useLang } from "../lib/lang.jsx";
import { useSaved } from "../lib/saved.jsx";
import { whatsappLink } from "../lib/contact.js";
import { money } from "../lib/money.js";
import Stepper from "./Stepper.jsx";
import ProductGallery, { galleryOf } from "./ProductGallery.jsx";

const CartIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>;

export default function ProductCard({ product }) {
  const { id, name, description, price, listPrice, percentOff, offer, imageUrl, badge, rating, reviews, inStock = true } = product;
  const { add } = useCart();
  const { t } = useLang();
  const { saved, toggle } = useSaved();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(0);   // counts clicks, so each one restarts the "Added" message
  const [viewing, setViewing] = useState(null);   // index of the slide opened full screen
  const [slide, setSlide] = useState(0);
  const strip = useRef(null);
  const media = galleryOf(product);
  const photos = media.filter((m) => m.type === "photo").length, videos = media.length - photos;
  const isSaved = saved.includes(id);
  const hasPrice = typeof price === "number";

  useEffect(() => {
    if (!added) return;
    const t = setTimeout(() => setAdded(0), 1600);
    return () => clearTimeout(t);
  }, [added]);

  return (
    <article className="prod">
      <div className="prod__img">
        {media.length > 0 && (
          // Swipe (or scroll) through the photos and videos; tapping one opens it full screen
          <div className="prod__slides" ref={strip} onScroll={(e) => setSlide(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}>
            {media.map((m, i) => (
              <button key={m.url} type="button" className="prod__slide" aria-label={t("gallery.open", { name })} onClick={() => setViewing(i)}>
                {m.type === "photo" ? <img src={m.url} alt={i ? "" : name} loading="lazy" draggable="false" />
                  : <><video src={m.url} muted playsInline preload="metadata" /><span className="prod__play" aria-hidden="true">▶</span></>}
              </button>
            ))}
          </div>
        )}
        {media.length > 1 && <>
          <button type="button" className="prod__arrow prod__arrow--prev" aria-label={t("gallery.prev")} hidden={slide === 0} onClick={() => strip.current.scrollBy({ left: -strip.current.clientWidth, behavior: "smooth" })}>‹</button>
          <button type="button" className="prod__arrow prod__arrow--next" aria-label={t("gallery.next")} hidden={slide >= media.length - 1} onClick={() => strip.current.scrollBy({ left: strip.current.clientWidth, behavior: "smooth" })}>›</button>
          <span className="prod__dots" aria-hidden="true">{media.map((m, i) => <i key={m.url} className={(i === slide ? "is-on" : "") + (m.type === "video" ? " is-video" : "")} />)}</span>
          <span className="prod__count">{photos > 0 && <>📷 {photos}</>}{videos > 0 && <> ▶ {videos}</>}</span>
        </>}
        {badge && <span className={"prod__badge" + (badge === "New" ? " prod__badge--new" : "")}>{t("product.badges")[badge] ?? badge}</span>}
        {listPrice && <span className="prod__off">−{percentOff}%{offer?.label && <small>{offer.label}</small>}</span>}
        <button type="button" className={"prod__heart" + (isSaved ? " is-on" : "")} aria-pressed={isSaved} aria-label={t("product.save", { name })} onClick={() => toggle(id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.6 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.3-8.5 11.2-8.5 11.2z" /></svg>
        </button>
      </div>
      <div className="prod__b">
        <h3>{name}</h3>
        {description && <p>{description}</p>}
        <div className="prod__meta">
          {typeof rating === "number" && <span className="prod__rating"><i aria-hidden="true">★</i> {rating}{reviews ? <small> ({reviews})</small> : null}</span>}
          <span className={"prod__stock" + (inStock ? "" : " is-out")}>{t(inStock ? "common.inStock" : "common.outOfStock")}</span>
          <span className="prod__price">{listPrice && <s aria-label={t("product.was", { price: money(listPrice) })}>{money(listPrice)}</s>}{hasPrice ? money(price) : t("product.askPrice")}</span>
        </div>
        <div className="prod__f">
          {hasPrice ? (
            <>
              <Stepper value={qty} onChange={setQty} label={t("product.qtyOf", { name })} />
              <button className="buy" type="button" disabled={!inStock} aria-label={t("product.addAria", { name })} onClick={() => { add(id, qty); setQty(1); setAdded((n) => n + 1); }}>
                {added ? t("product.added") : <><CartIcon /> {t("product.add")}</>}
              </button>
              <span className="sr-only" role="status">{added ? t("product.addedAria", { name }) : ""}</span>
            </>
          ) : (
            <a className="buy buy--ask" href={whatsappLink(`Hello Qurix, what is the price of the ${name}?`)} target="_blank" rel="noopener">{t("product.askWhatsapp")}</a>
          )}
        </div>
      </div>
      {viewing !== null && <ProductGallery product={product} start={viewing} onClose={() => setViewing(null)} />}
    </article>
  );
}
