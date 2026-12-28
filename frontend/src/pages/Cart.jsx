import { useState } from "react";
import { Link } from "react-router";
import ContactFields from "../components/ContactFields.jsx";
import Stepper from "../components/Stepper.jsx";
import ProductGallery, { galleryOf } from "../components/ProductGallery.jsx";
import { post } from "../lib/api.js";
import { useAuth } from "../lib/auth.jsx";
import { useCart } from "../lib/cart.jsx";
import { useProducts } from "../lib/useProducts.js";
import { whatsappLink } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";
import { money } from "../lib/money.js";

const canOrder = (p) => Boolean(p) && typeof p.price === "number" && p.inStock !== false;

// `order` is the server's answer, so the code, names and prices are the saved ones
function OrderPlaced({ order }) {
  const { user } = useAuth();
  const { t } = useLang();
  const message = [   // stays English: it goes to the team, with the order code
    `Hello Qurix, I placed order ${order.code}:`,
    ...order.lines.map((l) => `- ${l.qty} × ${l.name} (${money(l.price * l.qty)})`),
    `Subtotal: ${money(order.subtotal)}`,
  ].join("\n");
  return (
    <main className="container page">
      <div role="status">
        <h1 className="cart__title">{t("cart.thanks")}</h1>
        <p className="order-code">{t("cart.order")} <b>{order.code}</b> · {t("common.subtotal")} <b>{money(order.subtotal)}</b></p>
      </div>
      <p className="muted">{t("cart.lastStep")}</p>
      <a className="buy buy--big" href={whatsappLink(message)} target="_blank" rel="noopener">{t("cart.sendWhatsapp")}</a>
      {user && <Link to="/account" className="link-arrow">{t("common.followInAccount")}</Link>}
      <Link to="/shop" className="link-arrow">{t("common.keepShopping")}</Link>
    </main>
  );
}

export default function Cart() {
  const { lines, setQty, remove, clear } = useCart();
  const { user, setPopup } = useAuth();   // user: undefined while asking the server
  const { t } = useLang();
  const { status, products, retry } = useProducts();
  const [delivery, setDelivery] = useState("pickup");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [placed, setPlaced] = useState(null);
  const [viewing, setViewing] = useState(null);   // the product whose photos and videos are open

  if (placed) return <OrderPlaced order={placed} />;
  if (!lines.length) return (
    <main className="container page"><h1 className="cart__title">{t("cart.empty")}</h1><Link to="/shop" className="btn btn--grad">{t("common.goShop")}</Link></main>
  );
  if (status === "loading") return <main className="container page"><p className="muted" role="status">{t("cart.loading")}</p></main>;
  if (status === "error") return (
    <main className="container page"><h1 className="cart__title">{t("cart.errorH")}</h1><p className="muted">{t("cart.errorP")}</p><button type="button" className="btn btn--grad" onClick={retry}>{t("common.tryAgain")}</button></main>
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
      <h1 className="cart__title">{t("cart.title")}</h1>
      <div className="cart__grid">
        <ul className="cart__list">
          {items.map(({ id, qty, product }) => (
            <li key={id}>
              <div className="cart__img">
                {product?.imageUrl && <img src={product.imageUrl} alt="" />}
                {galleryOf(product).length > 0 && <button type="button" className="cart__open" aria-label={t("gallery.open", { name: product.name })} onClick={() => setViewing(product)}>
                  {galleryOf(product).length > 1 && <span>+{galleryOf(product).length - 1}</span>}
                </button>}
              </div>
              <div className="cart__name">
                <h2>{product?.name ?? t("cart.gone")}</h2>
                {product && <p className="muted">{canOrder(product) ? t("cart.each", { price: money(product.price) }) : t("cart.unavailable")}</p>}
              </div>
              {canOrder(product) && <Stepper value={qty} onChange={(n) => setQty(id, n)} label={t("product.qtyOf", { name: product.name })} />}
              <b>{canOrder(product) ? money(product.price * qty) : "—"}</b>
              <button type="button" className="cart__remove" aria-label={t("cart.removeAria", { name: product?.name ?? t("cart.item") })} onClick={() => remove(id)}>{t("cart.remove")}</button>
            </li>
          ))}
        </ul>
        <form className="cart__sum" onSubmit={placeOrder}>
          <p><span>{t("common.subtotal")}</span><b>{money(total)}</b></p>
          {order.length > 0 && user === null && (
            <div className="cart__gate">
              <h2>{t("cart.needAccountH")}</h2>
              <p className="muted">{t("cart.needAccountP")}</p>
              <button type="button" className="buy buy--big" onClick={() => setPopup("login")}>{t("cart.login")}</button>
              <button type="button" className="btn btn--ghost" onClick={() => setPopup("register")}>{t("cart.register")}</button>
            </div>
          )}
          {order.length > 0 && user && (
            <>
              <ContactFields defaultName={user.name} />
              <fieldset className="choice">
                <legend className="field__l">{t("cart.how")}</legend>
                <label><input type="radio" name="delivery" value="pickup" checked={delivery === "pickup"} onChange={() => setDelivery("pickup")} /> {t("common.pickup")}</label>
                <label><input type="radio" name="delivery" value="courier" checked={delivery === "courier"} onChange={() => setDelivery("courier")} /> {t("common.courier")}</label>
              </fieldset>
              {delivery === "courier" && <label className="input"><span className="field__l">{t("cart.address")}</span><textarea className="textarea" name="address" rows="3" autoComplete="street-address" required minLength="5" maxLength="500" /></label>}
              <label className="input"><span className="field__l">{t("cart.note")}</span><textarea className="textarea" name="note" rows="2" maxLength="1000" /></label>
              {error && <p className="form-error" role="alert">{error}</p>}
              <button type="submit" className="buy buy--big" disabled={sending}>{sending ? t("cart.placing") : t("cart.place")}</button>
              <p className="muted">{t("cart.payLater")}</p>
            </>
          )}
          <Link to="/shop" className="link-arrow">{t("common.keepShopping")}</Link>
        </form>
      </div>
      {viewing && <ProductGallery product={viewing} onClose={() => setViewing(null)} />}
    </main>
  );
}
