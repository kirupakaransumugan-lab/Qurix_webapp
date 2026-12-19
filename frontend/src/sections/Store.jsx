import { useState } from "react";
import { Link } from "react-router";
import ProductGrid from "../components/ProductGrid.jsx";
import CategoryChips from "../components/CategoryChips.jsx";
import { useLang } from "../lib/lang.jsx";
import { categoriesOf, useProducts } from "../lib/useProducts.js";

export default function Store() {
  const { t } = useLang();
  const { status, products, retry } = useProducts();
  const [filter, setFilter] = useState("All");
  const shown = products.filter((p) => filter === "All" || p.category === filter).slice(0, 4);
  return (
    <section className="section" id="store">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">{t("store.label")}</span><h2>{t("store.h2a")}<span className="t-grad">{t("store.h2b")}</span></h2></div>
          <CategoryChips categories={categoriesOf(products)} value={filter} onChange={setFilter} />
        </header>
        <ProductGrid status={status} products={shown} total={products.length} retry={retry} />
        {products.length > 0 && <Link to="/shop" className="btn btn--ghost store__all">{t("store.all")}</Link>}
      </div>
    </section>
  );
}
