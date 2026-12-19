// Turns the orders and quote requests from GET /api/account into what the dashboard shows.
// The statuses are the ones in backend/app/schema.sql.
export const STATUSES = {
  order: { new: "Order received", confirmed: "Confirmed", in_production: "In production", ready: "Ready", delivered: "Completed", cancelled: "Cancelled" },
  quote: { new: "In review", quoted: "Price ready", accepted: "Accepted", in_production: "In production", ready: "Ready", completed: "Completed", declined: "Declined" },
};
const IMAGES = { CNC: "/media/job-cnc.webp", Welding: "/media/job-welding.webp" };

export const FILTERS = {
  all: ["All", () => true],
  active: ["Active", (p) => !["delivered", "completed", "cancelled", "declined"].includes(p.status)],
  quotes: ["Open quotes", (p) => p.kind === "quote" && ["new", "quoted"].includes(p.status)],
  completed: ["Completed", (p) => ["delivered", "completed"].includes(p.status)],
};

const date = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "short", year: "numeric" });
export const showDate = (seconds) => date.format(seconds * 1000);
export const showYear = (seconds) => new Date(seconds * 1000).getFullYear();
export const showSize = (bytes) => (bytes < 1024 * 1024 ? Math.max(1, Math.round(bytes / 1024)) + " KB" : (bytes / 1024 / 1024).toFixed(1) + " MB");
export const twoDigits = (n) => String(n).padStart(2, "0");

// The admin panel uses these English words. The customer's dashboard passes its own language's (Account.jsx).
const ENGLISH = {
  status: (kind, status) => STATUSES[kind][status],
  shopOrder: "Shop order", piece: "1 piece", pieces: (n) => n + " pieces", more: (n) => ` + ${n} more`, job: (service) => service + " job",
};

export function describe(p, words = ENGLISH) {
  const status = { label: words.status(p.kind, p.status) ?? p.status, active: FILTERS.active[1](p) };
  if (p.kind === "order") {
    const [first, ...more] = p.items;
    const pieces = p.items.reduce((n, i) => n + i.qty, 0);
    return {
      ...status, image: first?.imageUrl,
      title: first ? first.name + (more.length ? words.more(more.length) : "") : words.shopOrder,
      tags: [words.shopOrder, pieces === 1 ? words.piece : words.pieces(pieces)],
    };
  }
  return {
    ...status, image: IMAGES[p.service] ?? "/media/job-printing.webp",
    // customers don't name their jobs, so use the file name or the first line they wrote
    title: p.files[0]?.name.replace(/\.[^.]+$/, "") || p.notes?.split("\n")[0] || words.job(p.service),
    tags: [p.service, p.material, p.quantity === 1 ? words.piece : words.pieces(p.quantity)].filter(Boolean),
  };
}
