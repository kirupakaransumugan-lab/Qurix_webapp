// Turns the orders and quote requests from GET /api/account into what the dashboard shows.
// The statuses are the ones in backend/app/schema.sql.
const LABELS = {
  order: { new: "Order received", confirmed: "Confirmed", delivered: "Completed", cancelled: "Cancelled" },
  quote: { new: "In review", quoted: "Price ready", accepted: "Accepted", completed: "Completed", declined: "Declined" },
};
const SHARED = { in_production: "In production", ready: "Ready" };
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

export function describe(p) {
  const status = { label: SHARED[p.status] ?? LABELS[p.kind][p.status] ?? p.status, active: FILTERS.active[1](p) };
  if (p.kind === "order") {
    const [first, ...more] = p.items;
    const pieces = p.items.reduce((n, i) => n + i.qty, 0);
    return {
      ...status, image: first?.imageUrl,
      title: first ? first.name + (more.length ? ` + ${more.length} more` : "") : "Shop order",
      tags: ["Shop order", pieces === 1 ? "1 piece" : pieces + " pieces"],
    };
  }
  return {
    ...status, image: IMAGES[p.service] ?? "/media/job-printing.webp",
    // customers don't name their jobs, so use the file name or the first line they wrote
    title: p.files[0]?.name.replace(/\.[^.]+$/, "") || p.notes?.split("\n")[0] || p.service + " job",
    tags: [p.service, p.material, p.quantity === 1 ? "1 piece" : p.quantity + " pieces"].filter(Boolean),
  };
}
