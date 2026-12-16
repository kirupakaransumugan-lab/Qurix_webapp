import { money } from "../lib/money.js";

const flip = (list, value) => (list.includes(value) ? list.filter((x) => x !== value) : [...list, value]);

function Group({ title, children }) {
  return <details className="filter" open><summary>{title}</summary>{children}</details>;
}

function Check({ label, count, checked, onChange }) {
  return (
    <label className="check"><input type="checkbox" checked={checked} onChange={onChange} /><span>{label} <small>({count})</small></span></label>
  );
}

// `filters` is the current choice; `set` changes part of it. `bounds` = [lowest, highest] price, or null.
export default function ShopFilters({ open, filters, set, clear, active, categories, products, savedCount, bounds }) {
  const inStock = products.filter((p) => p.inStock !== false).length;
  const [lo, hi] = bounds ?? [0, 0];
  const min = filters.min ?? lo, max = filters.max ?? hi;
  const pct = (n) => ((n - lo) / (hi - lo || 1)) * 100 + "%";
  return (
    <aside className={"filters-panel" + (open ? " is-open" : "")} id="shopFilters" aria-label="Filter products">
      <div className="filters-panel__head"><h2>Filter Products</h2>{active && <button type="button" onClick={clear}>Clear all</button>}</div>
      <label className="search">
        <input type="search" placeholder="Search products..." aria-label="Search products" value={filters.search} onChange={(e) => set({ search: e.target.value })} />
        <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.5 4.5" /></svg>
      </label>
      <Group title="Category">
        {categories.map(([name, count]) => <Check key={name} label={name} count={count} checked={filters.categories.includes(name)} onChange={() => set({ categories: flip(filters.categories, name) })} />)}
      </Group>
      {bounds && (
        <Group title="Price Range">
          <div className="range" style={{ "--from": pct(min), "--to": pct(max) }}>
            {/* at either end there is no limit, so products without a price stay visible */}
            <input type="range" aria-label="Lowest price" aria-valuetext={money(min)} min={lo} max={hi} step="100" value={min}
              onChange={(e) => { const v = Math.min(+e.target.value, max - 100); set({ min: v <= lo ? null : v }); }} />
            <input type="range" aria-label="Highest price" aria-valuetext={money(max)} min={lo} max={hi} step="100" value={max}
              onChange={(e) => { const v = Math.max(+e.target.value, min + 100); set({ max: v >= hi ? null : v }); }} />
          </div>
          <div className="range__values"><output>{money(min)}</output><output>{money(max)}</output></div>
        </Group>
      )}
      <Group title="Availability">
        <Check label="In Stock" count={inStock} checked={filters.stock.includes(true)} onChange={() => set({ stock: flip(filters.stock, true) })} />
        <Check label="Out of Stock" count={products.length - inStock} checked={filters.stock.includes(false)} onChange={() => set({ stock: flip(filters.stock, false) })} />
      </Group>
      <Group title="Saved">
        <Check label="Only my saved items" count={savedCount} checked={filters.savedOnly} onChange={() => set({ savedOnly: !filters.savedOnly })} />
      </Group>
    </aside>
  );
}
