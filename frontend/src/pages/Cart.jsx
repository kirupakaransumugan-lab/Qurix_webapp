import { useState } from "react";
import { Link } from "react-router";
import ContactFields from "../components/ContactFields.jsx";
import Stepper from "../components/Stepper.jsx";
import { post } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useCart } from "../lib/cart.jsx";
import { useProducts } from "../lib/useProducts.js";
import { whatsappLink } from "../lib/contact.js";
import { money } from "../lib/money.js";

const canOrder = (p) => Boolean(p) && typeof p.price === "number" && p.inStock !== false;

// `order` is the server's answer, so the code, names and prices are the saved ones
function OrderPlaced({ order }) {
  const { user } = useAuth();
  const message = [
    `Hello Qurix, I placed order ${order.code}:`,
    ...order.lines.map((l) => `- ${l.qty} × ${l.name} (${money(l.price * l.qty)})`),
    `Subtotal: ${money(order.subtotal)}`,
  ].join("\n");
  return (
    <main className="container page">
      <div role="status">
        <h1 className="cart__title">Thank you, we have your order.</h1>
        <p className="order-code">Order <b>{order.code}</b> · Subtotal <b>{money(order.subtotal)}</b></p>
      </div>
      <p className="muted">Last step: send it to us on WhatsApp, and we'll confirm delivery, discount and payment.</p>
      <a className="buy buy--big" href={whatsappLink(message)} target="_blank" rel="noopener">Send order on WhatsApp</a>
      {user && <Link to="/account" className="link-arrow">Follow it in your account</Link>}
      <Link to="/shop" className="link-arrow">Continue shopping</Link>
    </main>
  );
}

export default function Cart() {
  const { lines, setQty, remove, clear } = useCart();
  const { status, products, retry } = useProducts();
  const [delivery, setDelivery] = useState("pickup");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState(null);

  if (placed) return <OrderPlaced order={placed} />;
  if (!lines.length) return (
    <main className="container page"><h1 className="cart__title">Your cart is empty.</h1><Link to="/shop" className="btn btn--grad">Go to the shop</Link></main>
  );
  if (status === "loading") return <main className="container page"><p className="muted" role="status">Loading your cart…</p></main>;
  if (status === "error") return (
    <main className="container page"><h1 className="cart__title">We couldn't load your cart.</h1><p className="muted">Your items are still saved.</p><button type="button" className="btn btn--grad" onClick={retry}>Try again</button></main>
  );

  // Names and prices come from the server. Anything no longer sold is shown, but can't be ordered.
  const items = lines.map((l) => ({ ...l, product: products.find((p) => p.id === l.id) }));
  const order = items.filter((i) => canOrder(i.product));
  const total = order.reduce((sum, i) => sum + i.product.price * i.qty, 0);

  const placeOrder = async (e) => {
    e.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const fields = Object.fromEntries(new FormData(e.currentTarget));
      const answer = await post("/api/orders", { ...fields, items: order.map(({ id, qty }) => ({ id, qty })) });
      setPlaced(answer);
      clear();
      window.scrollTo(0, 0);
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  return (
    <main className="container cart">
      <h1 className="cart__title">Your cart</h1>
      <div className="cart__grid">
        <ul className="cart__list">
          {items.map(({ id, qty, product }) => (
            <li key={id}>
              <div className="cart__img">{product?.imageUrl && <img src={product.imageUrl} alt="" />}</div>
              <div className="cart__name">
                <h2>{product?.name ?? "This product is no longer sold"}</h2>
                {product && <p className="muted">{canOrder(product) ? money(product.price) + " each" : "Not available right now"}</p>}
              </div>
              {canOrder(product) && <Stepper value={qty} onChange={(n) => setQty(id, n)} label={`Quantity of ${product.name}`} />}
              <b>{canOrder(product) ? money(product.price * qty) : "—"}</b>
              <button type="button" className="cart__remove" aria-label={`Remove ${product?.name ?? "item"}`} onClick={() => remove(id)}>Remove</button>
            </li>
          ))}
        </ul>
        <form className="cart__sum" onSubmit={placeOrder}>
          <p><span>Subtotal</span><b>{money(total)}</b></p>
          {order.length > 0 && (
            <>
              <ContactFields />
              <fieldset className="choice">
                <legend className="field__l">How would you like to get it?</legend>
                <label><input type="radio" name="delivery" value="pickup" checked={delivery === "pickup"} onChange={() => setDelivery("pickup")} /> Pick up in Jaffna</label>
                <label><input type="radio" name="delivery" value="courier" checked={delivery === "courier"} onChange={() => setDelivery("courier")} /> Courier</label>
              </fieldset>
              {delivery === "courier" && <label className="input"><span className="field__l">Delivery address</span><textarea className="textarea" name="address" rows="3" autoComplete="street-address" required minLength="5" maxLength="500" /></label>}
              <label className="input"><span className="field__l">Note (optional)</span><textarea className="textarea" name="note" rows="2" maxLength="1000" /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="buy buy--big" disabled={sending}>{sending ? "Placing order…" : "Place order"}</button>
              <p className="muted">You don't pay now. We confirm delivery, discount and payment with you on WhatsApp.</p>
            </>
          )}
          <Link to="/shop" className="link-arrow">Continue shopping</Link>
        </form>
      </div>
    </main>
  );
}
