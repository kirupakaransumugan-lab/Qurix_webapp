// Every number in the admin panel is worked out here, from GET /api/admin/data.
import { describe, STATUSES } from "./projects.js";

const DAY = 86400;
const STARTED = ["confirmed", "accepted", "in_production", "ready"];
const FINISHED = ["delivered", "completed"];

// A quote request becomes an order once the customer accepts the price
export const isOrder = (j) => j.kind === "order" || STARTED.includes(j.status) || FINISHED.includes(j.status);
export const isQuote = (j) => !isOrder(j);
export const isProject = (j) => STARTED.includes(j.status);              // being worked on now
export const isFinished = (j) => FINISHED.includes(j.status);
export const isNew = (j) => j.status === "new";                          // waiting for an answer from us
// Revenue = confirmed work, on the day it was ordered. Money received is under Billing.
export const revenueOf = (j) => (isProject(j) || isFinished(j) ? valueOf(j) ?? 0 : 0);
export const valueOf = (j) => j.subtotal ?? j.price ?? null;

// The colour belongs to the service, everywhere. Checked to be distinct for colour-blind people.
export const SERVICES = [
  ["CNC", "CNC Machining", "#e8323f"], ["Welding", "Welding & Fabrication", "#9a5cf0"], ["3D Printing", "3D Printing", "#d9820f"],
  ["Design", "Design", "#3987e5"], ["Shop", "Shop Products", "#199e70"],
].map(([key, label, colour]) => ({ key, label, colour }));
export const serviceOf = (j) => SERVICES.find((s) => s.key === (j.kind === "order" ? "Shop" : j.service)) ?? SERVICES[3];

export const TONES = { new: "amber", quoted: "violet", confirmed: "teal", accepted: "teal", in_production: "blue", ready: "violet", delivered: "green", completed: "green", cancelled: "grey", declined: "grey" };
export const statusLabel = (j) => STATUSES[j.kind][j.status] ?? j.status;
const PATHS = { order: ["new", "confirmed", "in_production", "ready", "delivered"], quote: ["accepted", "in_production", "ready", "completed"] };
export const nextStatus = (j) => { const path = PATHS[j.kind], i = path.indexOf(j.status); return i < 0 ? undefined : path[i + 1]; };

export const sum = (list, f) => list.reduce((n, x) => n + f(x), 0);
export const count = new Intl.NumberFormat("en-LK", { maximumFractionDigits: 0 }).format;
export const short = (n) => (n >= 1e6 ? +(n / 1e6).toFixed(2) + "M" : n >= 1e3 ? +(n / 1e3).toFixed(1) + "K" : String(n));

export function ago(seconds) {
  const minutes = Math.max(0, Math.floor((Date.now() / 1000 - seconds) / 60));
  if (minutes < 1) return "just now";
  for (const [size, word] of [[1440, "day"], [60, "hour"], [1, "minute"]]) {
    const n = Math.floor(minutes / size);
    if (n) return `${n} ${word}${n > 1 ? "s" : ""} ago`;
  }
}

// The last `n` months, oldest first; months without anything are 0
export function byMonth(list, n, value) {
  const now = new Date();
  const months = Array.from({ length: n }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - n + 1 + i, 1);
    return { id: d.getFullYear() * 12 + d.getMonth(), label: d.toLocaleString("en", { month: "short" }), year: d.getFullYear(), value: 0 };
  });
  for (const x of list) {
    const d = new Date(x.created * 1000);
    const month = months[d.getFullYear() * 12 + d.getMonth() - months[0].id];
    if (month) month.value += value(x);
  }
  return months;
}

// The last 30 days compared with the 30 days before them
export function trend(list, value = () => 1) {
  const age = (x) => Date.now() / 1000 - x.created;
  const recent = sum(list.filter((x) => age(x) <= 30 * DAY), value);
  const before = sum(list.filter((x) => age(x) > 30 * DAY && age(x) <= 60 * DAY), value);
  return { recent, percent: before ? Math.round((recent / before - 1) * 100) : null };
}

export function byService(jobs) {
  return SERVICES.map((s) => {
    const own = jobs.filter((j) => serviceOf(j) === s);
    return { ...s, count: own.length, revenue: sum(own, revenueOf) };
  });
}

// 0767616811, +94 76 761 6811 and 94767616811 are the same phone
const phoneKey = (phone) => phone.replace(/\D/g, "").slice(-9);
export const whatsappNumber = (phone) => phone.replace(/\D/g, "").replace(/^00/, "").replace(/^0(?=\d{9}$)/, "94");

// Everyone who ordered, asked for a quote, registered, or was added by hand. Matched by account, then by phone.
export function customersOf({ jobs, users, customers }) {
  const list = [], byPhone = new Map(), byUser = new Map();
  const add = (person) => { const c = { jobs: [], email: null, phone: null, note: null, ...person }; list.push(c); return c; };
  for (const u of users) if (u.role === "user") byUser.set(u.id, add({ key: "u" + u.id, name: u.name, email: u.email, created: u.created, registered: true }));
  const withPhone = (person) => {
    const key = phoneKey(person.phone);
    if (!byPhone.has(key)) byPhone.set(key, add({ ...person, key }));
    return byPhone.get(key);
  };
  for (const j of jobs) {
    const own = byUser.get(j.userId);
    if (own) {
      own.phone ??= j.phone;   // jobs are newest first, so this is the latest number
      if (!byPhone.has(phoneKey(j.phone))) byPhone.set(phoneKey(j.phone), own);
      own.jobs.push(j);
    }
  }
  for (const j of jobs) if (!byUser.has(j.userId)) {
    const c = withPhone({ name: j.customer, phone: j.phone, created: j.created });
    c.jobs.push(j);
    c.created = Math.min(c.created, j.created);
  }
  for (const m of customers) {
    const c = withPhone({ name: m.name, phone: m.phone, created: m.created });
    c.email ??= m.email;
    c.note ??= m.note;
  }
  for (const c of list) {
    c.spent = sum(c.jobs, revenueOf);
    c.jobs.sort((a, b) => b.created - a.created);
  }
  return list.sort((a, b) => b.created - a.created);
}

export function search(text, jobs, customers) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return [];
  const digits = text.replace(/\D/g, "");
  const has = (...parts) => { const all = parts.filter(Boolean).join(" ").toLowerCase(); return words.every((w) => all.includes(w)); };
  const phone = (p) => digits.length >= 4 && p && phoneKey(p).includes(digits.replace(/^(94|0)/, ""));
  return [
    ...customers.filter((c) => has(c.name, c.email) || phone(c.phone)).slice(0, 3)
      .map((c) => ({ key: c.key, to: "/admin/customers/" + c.key, title: c.name, sub: "Customer · " + (c.phone ?? c.email) })),
    ...jobs.filter((j) => has(j.code, j.customer, describe(j).title, serviceOf(j).label) || phone(j.phone))
      .map((j) => ({ key: j.code, to: "/admin/jobs/" + j.code, title: `${j.code} · ${describe(j).title}`, sub: `${j.customer} · ${statusLabel(j)}` })),
  ].slice(0, 8);
}

// Opens in Excel. A cell starting with = + - @ would run as a formula, so those get a ' in front.
export function downloadCsv(name, rows) {
  const cell = (v) => { const t = v == null ? "" : String(v); return `"${(typeof v === "string" && /^[=+\-@\t\r]/.test(t) ? "'" + t : t).replaceAll('"', '""')}"`; };
  const url = URL.createObjectURL(new Blob(["﻿" + rows.map((r) => r.map(cell).join(",")).join("\r\n")], { type: "text/csv" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
