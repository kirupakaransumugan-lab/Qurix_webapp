import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";
import ProductCard from "./ProductCard.jsx";

// `products` is what to show; `total` is how many exist before filtering.
export default function ProductGrid({ status, products, total, retry, list = false, onClear }) {
  const { t } = useLang();
  if (status === "loading") {
    return (
      <div className="products" role="status" aria-label={t("shop.loading")}>
        {[0, 1, 2, 3].map((i) => <div key={i} className="prod prod--ghost"><div className="prod__img" /><div className="prod__b" /></div>)}
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="shop-note" role="alert">
        <h3>{t("shop.errorH")}</h3>
        <p>{t("shop.errorP")}</p>
        <button type="button" className="btn btn--grad" onClick={retry}>{t("common.tryAgain")}</button>
      </div>
    );
  }
  if (total === 0) {
    return (
      <div className="shop-note">
        <h3>{t("shop.soonH")}</h3>
        <p>{t("shop.soonP")}</p>
        <Link to="/#quote" className="btn btn--grad">{t("shop.getQuote")}</Link>
      </div>
    );
  }
  if (products.length === 0) {
    return (
      <div className="shop-note" role="status">
        <h3>{t("shop.noneH")}</h3>
        <p>{t("shop.noneP")}</p>
        {onClear && <button type="button" className="btn btn--grad" onClick={onClear}>{t("shop.clearFilters")}</button>}
      </div>
    );
  }
  return <div className={"products" + (list ? " is-list" : "")}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
