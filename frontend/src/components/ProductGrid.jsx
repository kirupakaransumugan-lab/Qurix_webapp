import { Link } from "react-router";
import ProductCard from "./ProductCard.jsx";

// `products` is what to show; `total` is how many exist before filtering.
export default function ProductGrid({ status, products, total, retry, list = false, onClear }) {
  if (status === "loading") {
    return (
      <div className="products" role="status" aria-label="Loading products">
        {[0, 1, 2, 3].map((i) => <div key={i} className="prod prod--ghost"><div className="prod__img" /><div className="prod__b" /></div>)}
      </div>
    );
  }
  if (status === "error") {
    return (
      <div className="shop-note" role="alert">
        <h3>We couldn't load the products.</h3>
        <p>Check your connection and try again.</p>
        <button type="button" className="btn btn--grad" onClick={retry}>Try again</button>
      </div>
    );
  }
  if (total === 0) {
    return (
      <div className="shop-note">
        <h3>Products are coming soon.</h3>
        <p>Need something made now? Send us your idea and we'll quote it.</p>
        <Link to="/#quote" className="btn btn--grad">Get a quote</Link>
      </div>
    );
  }
  if (products.length === 0) {
    return (
      <div className="shop-note" role="status">
        <h3>Nothing matches that.</h3>
        <p>Try another word or fewer filters.</p>
        {onClear && <button type="button" className="btn btn--grad" onClick={onClear}>Clear filters</button>}
      </div>
    );
  }
  return <div className={"products" + (list ? " is-list" : "")}>{products.map((p) => <ProductCard key={p.id} product={p} />)}</div>;
}
