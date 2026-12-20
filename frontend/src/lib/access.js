// What a second admin can be allowed to do. The same names as in backend/app/access.py.
// This only decides what the panel shows: the server checks every request by itself.
export const AREAS = [
  ["Billing", [
    ["billing.view", "See bills and payments", "Every bill, who paid and what is still owed."],
    ["billing.create", "Make bills", "From confirmed orders, or for other work.", "billing.view"],
    ["billing.discount", "Give discounts", "Take money off a bill.", "billing.create"],
    ["billing.payments", "Record payments", "Mark cash, bank or card payments as received.", "billing.view"],
    ["billing.cancel", "Cancel bills and payments", "Always with a reason, and they stay visible.", "billing.view"],
  ]],
  ["Orders and customers", [
    ["orders.view", "See orders, quotes and customers", "Names, phone numbers and uploaded files too."],
    ["orders.manage", "Change orders and quotes", "Set prices, move orders forward, add new ones.", "orders.view"],
  ]],
  ["Shop", [["catalog", "Products, services and offers", "Change products, prices, stock and offers."]]],
];
export const PERMISSIONS = AREAS.flatMap(([, list]) => list);
export const BILLING_ONLY = ["billing.view", "billing.create", "billing.payments"];
const needs = Object.fromEntries(PERMISSIONS.map(([key, , , need]) => [key, need]));

// Ticking one also ticks what it needs; unticking one also unticks what needs it
export function toggle(list, key) {
  if (!list.includes(key)) {
    const more = [key];
    while (needs[more[0]]) more.unshift(needs[more[0]]);
    return [...new Set([...list, ...more])];
  }
  const gone = new Set([key]);
  for (const [k] of PERMISSIONS) if (gone.has(needs[k])) gone.add(k);   // the list goes from general to specific
  return list.filter((k) => !gone.has(k));
}

export const isStaff = (user) => user?.role === "admin" || user?.role === "staff";
export const can = (user, permission) => user?.role === "admin" || (user?.role === "staff" && !!user.permissions?.includes(permission));
export const ROLES = { admin: ["Main admin", "violet"], staff: ["2nd admin", "teal"], user: ["Customer", "grey"] };
