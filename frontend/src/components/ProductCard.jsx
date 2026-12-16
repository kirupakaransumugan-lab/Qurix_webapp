import { useEffect, useState } from "react";
import { useCart } from "../lib/cart.jsx";
import { useSaved } from "../lib/saved.jsx";
import { whatsappLink } from "../lib/contact.js";
import { money } from "../lib/money.js";
import Stepper from "./Stepper.jsx";

const CartIcon = () => <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 4h2l2.4 11.2a2 2 0 0 0 2 1.6h7.7a2 2 0 0 0 2-1.5L21 8H6.2" /><circle cx="10" cy="20.5" r="1.3" /><circle cx="17" cy="20.5" r="1.3" /></svg>;

export default function ProductCard({ product: { id, name, description, price, imageUrl, badge, rating, reviews, inStock = true } }) {
  const { add } = useCart();
  const { saved, toggle } = useSaved();
  const [qty, setQty] = useState(1);
  const [added, setAdded] = useState(0);   // counts clicks, so each one restarts the "Added" message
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
        {imageUrl && <img src={imageUrl} alt={name} loading="lazy" />}
        {badge && <span className={"prod__badge" + (badge === "New" ? " prod__badge--new" : "")}>{badge}</span>}
        <button type="button" className={"prod__heart" + (isSaved ? " is-on" : "")} aria-pressed={isSaved} aria-label={`Save ${name}`} onClick={() => toggle(id)}>
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5S3.5 15.6 3.5 9.3A4.8 4.8 0 0 1 12 6.4a4.8 4.8 0 0 1 8.5 2.9c0 6.3-8.5 11.2-8.5 11.2z" /></svg>
        </button>
      </div>
      <div className="prod__b">
        <h3>{name}</h3>
        {description && <p>{description}</p>}
        <div className="prod__meta">
          {typeof rating === "number" && <span className="prod__rating"><i aria-hidden="true">★</i> {rating}{reviews ? <small> ({reviews})</small> : null}</span>}
          <span className={"prod__stock" + (inStock ? "" : " is-out")}>{inStock ? "In stock" : "Out of stock"}</span>
          <span className="prod__price">{hasPrice ? money(price) : "Ask for price"}</span>
        </div>
        <div className="prod__f">
          {hasPrice ? (
            <>
              <Stepper value={qty} onChange={setQty} label={`Quantity of ${name}`} />
              <button className="buy" type="button" disabled={!inStock} aria-label={`Add ${name} to cart`} onClick={() => { add(id, qty); setQty(1); setAdded((n) => n + 1); }}>
                {added ? "Added ✓" : <><CartIcon /> Add to Cart</>}
              </button>
              <span className="sr-only" role="status">{added ? `${name} added to cart` : ""}</span>
            </>
          ) : (
            <a className="buy buy--ask" href={whatsappLink(`Hello Qurix, what is the price of the ${name}?`)} target="_blank" rel="noopener">Ask on WhatsApp</a>
          )}
        </div>
      </div>
    </article>
  );
}
