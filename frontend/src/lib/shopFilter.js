export const PAGE_SIZE = 12;

export const SORTS = {
  newest: ["Newest", null],   // the order the server sends. Labels are in i18n/strings.js (shop.sorts)
  low: ["Price: low to high", (a, b) => byPrice(a, b, 1)],
  high: ["Price: high to low", (a, b) => byPrice(a, b, -1)],
  name: ["Name: A to Z", (a, b) => a.name.localeCompare(b.name)],
};

// Products without a price always go last
function byPrice(a, b, dir) {
  if (a.price == null || b.price == null) return (a.price == null) - (b.price == null);
  return (a.price - b.price) * dir;
}

// Ends of the price slider, rounded outwards to tidy numbers
export function priceBounds(products) {
  const prices = products.map((p) => p.price).filter((n) => typeof n === "number");
  if (!prices.length) return null;
  return [Math.floor(Math.min(...prices) / 500) * 500, Math.ceil(Math.max(...prices) / 500) * 500];
}

// Nothing ticked in a group means "don't filter by it". min/max null means no limit.
export function filterProducts(products, { search = "", categories = [], min = null, max = null, stock = [], savedIds = null, sort = "newest" }) {
  const words = search.toLowerCase().split(/\s+/).filter(Boolean);
  const shown = products.filter((p) => {
    const text = `${p.name} ${p.description ?? ""} ${p.category ?? ""}`.toLowerCase();
    return words.every((w) => text.includes(w))
      && (!categories.length || categories.includes(p.category))
      && (!stock.length || stock.includes(p.inStock !== false))
      && (!savedIds || savedIds.includes(p.id))
      && ((min === null && max === null) || (p.price != null && p.price >= (min ?? 0) && p.price <= (max ?? Infinity)));
  });
  return SORTS[sort][1] ? shown.sort(SORTS[sort][1]) : shown;
}
