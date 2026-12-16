import { useState } from "react";
import { Link } from "react-router";
import ProductGrid from "../components/ProductGrid.jsx";
import CategoryChips from "../components/CategoryChips.jsx";
import { categoriesOf, useProducts } from "../lib/useProducts.js";

export default function Store() {
  const { status, products, retry } = useProducts();
  const [filter, setFilter] = useState("All");
  const shown = products.filter((p) => filter === "All" || p.category === filter).slice(0, 4);
  return (
    <section className="section" id="store">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">(06) — Q Store</span><h2>Ready-made, <span className="t-grad">ready to order.</span></h2></div>
          <CategoryChips categories={categoriesOf(products)} value={filter} onChange={setFilter} />
        </header>
        <ProductGrid status={status} products={shown} total={products.length} retry={retry} />
        {products.length > 0 && <Link to="/shop" className="btn btn--ghost store__all">See all products</Link>}
      </div>
    </section>
  );
}
