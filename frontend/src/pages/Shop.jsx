import { useState } from "react";
import { Link } from "react-router";
import ProductGrid from "../components/ProductGrid.jsx";
import ShopFilters from "../components/ShopFilters.jsx";
import { categoriesOf, useProducts } from "../lib/useProducts.js";
import { useLang } from "../lib/lang.jsx";
import { useSaved } from "../lib/saved.jsx";
import { PAGE_SIZE, SORTS, filterProducts, priceBounds } from "../lib/shopFilter.js";

const NONE = { search: "", categories: [], min: null, max: null, stock: [], savedOnly: false };
const ICONS = {
  "3D Printed": <path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" />,
  "CNC Parts": <path d="M6 3h12v6l-3 3v3h-1.5L12 20l-1.5-5H9v-3L6 9zM6 9h12" />,
  "Lathe Parts": <path d="M3 9h5v6H3zM8 7h8v10H8zM16 9.5h5v5h-5zM11 7v10" />,
  Fabricated: <path d="M4 17 16 5l3 3L7 20H4zM13 8l3 3" />,
  "Kits & Modules": <path d="M7 7h10v10H7zM10 10h4v4h-4zM9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4" />,
  Materials: <path d="M5 4h14v3H5zM5 17h14v3H5zM7 7v10M17 7v10M7 10.3h10M7 13.7h10" />,
};
const Icon = ({ children }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;

function Pill({ on, onClick, children }) {
  return <button type="button" className={"pill" + (on ? " is-on" : "")} aria-pressed={on} onClick={onClick}>{children}</button>;
}

export default function Shop() {
  const { t } = useLang();
  const { status, products, retry } = useProducts();
  const { saved } = useSaved();
  const [filters, setFilters] = useState(NONE);
  const [sort, setSort] = useState("newest");
  const [view, setView] = useState("grid");
  const [page, setPage] = useState(1);
  const [panel, setPanel] = useState(false);   // small screens: the filters start folded away

  const set = (patch) => { setFilters((f) => ({ ...f, ...patch })); setPage(1); };
  const clear = () => { setFilters(NONE); setPage(1); };
  const active = JSON.stringify(filters) !== JSON.stringify(NONE);

  const categories = categoriesOf(products).map((c) => [c, products.filter((p) => p.category === c).length]);
  const shown = filterProducts(products, { ...filters, savedIds: filters.savedOnly ? saved : null, sort });
  const pages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const current = Math.min(page, pages);
  const first = (current - 1) * PAGE_SIZE;
  const visible = shown.slice(first, first + PAGE_SIZE);
  const goTo = (n) => { setPage(n); document.getElementById("products").scrollIntoView(); };

  return (
    <main id="top" className="shop">
      <section className="shop-hero">
        <img className="shop-hero__img" src="/media/shop-hero.webp" alt="" width="1874" height="554" />
        <div className="shop-wrap">
          <p className="shop-hero__tag">{t("shop.tag")}</p>
          <h1>{t("shop.h1a")}<br />{t("shop.h1b")}<i>.</i></h1>
          <p className="shop-hero__sub">{t("shop.sub")}</p>
          <ul>
            <li><Icon><path d="M12 3 4 7.5v9L12 21l8-4.5v-9zM4 7.5l8 4.5 8-4.5M12 12v9" /></Icon>{t("shop.perks")[0]}</li>
            <li><Icon><path d="M2.5 6h11v10h-11zM13.5 9.5H18l3.5 3.5v3h-8" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17.5" cy="17.5" r="1.8" /></Icon>{t("shop.perks")[1]}</li>
            <li><Icon><path d="M12 3 5 5.5V11c0 5 3 8 7 10 4-2 7-5 7-10V5.5zM9 11.8l2.2 2.2L15.2 10" /></Icon>{t("shop.perks")[2]}</li>
          </ul>
        </div>
      </section>

      <div className="shop-wrap" id="products">
        {products.length > 0 && (
          <div className="shop-cats">
            <h2>{t("shop.heading")}</h2>
            <div className="pills" role="group" aria-label={t("shop.category")}>
              <Pill on={!filters.categories.length} onClick={() => set({ categories: [] })}>{t("shop.allProducts")} <small>({products.length})</small></Pill>
              {categories.map(([c, n]) => <Pill key={c} on={filters.categories.includes(c)} onClick={() => set({ categories: [c] })}>{ICONS[c] && <Icon>{ICONS[c]}</Icon>}{c} <small>({n})</small></Pill>)}
            </div>
          </div>
        )}
        <div className={products.length ? "shop-body" : undefined}>
          {products.length > 0 && <ShopFilters open={panel} filters={filters} set={set} clear={clear} active={active} categories={categories} products={products} savedCount={products.filter((p) => saved.includes(p.id)).length} bounds={priceBounds(products)} />}
          <div className="shop-main">
            {products.length > 0 && (
              <div className="shop-bar">
                <button type="button" className="shop-bar__filters" aria-expanded={panel} aria-controls="shopFilters" onClick={() => setPanel(!panel)}>{t(panel ? "shop.hideFilters" : "shop.filters")}</button>
                <span role="status">{shown.length ? t("shop.showing", { from: first + 1, to: first + visible.length, n: shown.length, what: t(shown.length === 1 ? "shop.product" : "shop.products") }) : t("shop.none")}</span>
                <label className="shop-sort">{t("shop.sortBy")}
                  <select value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }}>
                    {Object.keys(SORTS).map((key) => <option key={key} value={key}>{t("shop.sorts")[key]}</option>)}
                  </select>
                </label>
                <div className="shop-view" role="group" aria-label={t("shop.layout")}>
                  <button type="button" aria-label={t("shop.grid")} aria-pressed={view === "grid"} onClick={() => setView("grid")}><Icon><path d="M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z" /></Icon></button>
                  <button type="button" aria-label={t("shop.list")} aria-pressed={view === "list"} onClick={() => setView("list")}><Icon><path d="M4 6h.01M4 12h.01M4 18h.01M8.5 6H20M8.5 12H20M8.5 18H20" /></Icon></button>
                </div>
              </div>
            )}
            <ProductGrid status={status} products={visible} total={products.length} retry={retry} list={view === "list"} onClear={clear} />
            {pages > 1 && (
              <nav className="pager" aria-label={t("shop.pages")}>
                {Array.from({ length: pages }, (_, i) => <button key={i} type="button" aria-label={t("shop.page", { n: i + 1 })} aria-current={i + 1 === current ? "page" : undefined} onClick={() => goTo(i + 1)}>{i + 1}</button>)}
              </nav>
            )}
          </div>
        </div>
        {products.length > 0 && (
          <div className="shop-custom">
            <div><h2>{t("shop.customH")}</h2><p>{t("shop.customP")}</p></div>
            <Link to="/#quote" className="btn btn--grad">{t("shop.upload")}</Link>
          </div>
        )}
      </div>
    </main>
  );
}
