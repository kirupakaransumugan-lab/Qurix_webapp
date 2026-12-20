import { useState } from "react";
import { byMonth, byService, downloadCsv, isOrder, revenueOf, serviceOf, statusLabel, sum, valueOf } from "../../lib/admin.js";
import { post } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.jsx";
import { money } from "../../lib/money.js";
import { describe, showDate } from "../../lib/projects.js";
import { RevenueChart } from "./charts.jsx";
import { Card, Field, PageHead, Problem, Table, useAdmin } from "./parts.jsx";

export function Reports() {
  const { jobs } = useAdmin();
  const [months, setMonths] = useState(12);
  const now = new Date(), from = new Date(now.getFullYear(), now.getMonth() - months + 1, 1) / 1000;
  const orders = jobs.filter((j) => isOrder(j) && j.created >= from);
  const revenue = byMonth(orders, months, revenueOf), counts = byMonth(orders, months, () => 1);
  const products = new Map();
  for (const j of orders) if (j.kind === "order" && revenueOf(j)) for (const i of j.items) {
    const p = products.get(i.name) ?? { qty: 0, revenue: 0 };
    products.set(i.name, { qty: p.qty + i.qty, revenue: p.revenue + i.qty * i.price });
  }
  const today = [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n) => String(n).padStart(2, "0")).join("-");
  const save = () => downloadCsv(`qurix-orders-${today}.csv`, [
    ["Number", "Date", "Customer", "Phone", "Service", "Project", "Status", "Value (LKR)", "Counted as revenue (LKR)"],
    ...orders.map((j) => [j.code, showDate(j.created), j.customer, j.phone, serviceOf(j).label, describe(j).title, statusLabel(j), valueOf(j), revenueOf(j)]),
  ]);
  return (
    <>
      <PageHead title="Reports">
        <select aria-label="Months" value={months} onChange={(e) => setMonths(+e.target.value)}><option value="6">Last 6 months</option><option value="12">Last 12 months</option><option value="24">Last 24 months</option></select>
        <button type="button" className="adm-btn" disabled={!orders.length} onClick={save}>Download for Excel</button>
      </PageHead>
      <p className="adm-note">Revenue is every confirmed order and accepted quote, on the day it was ordered, before delivery and discounts. Money actually received is under Billing.</p>
      <Card title={"Revenue: " + money(sum(orders, revenueOf))}><RevenueChart months={revenue} /></Card>
      <div className="adm-row adm-row--half">
        <Card title="By month"><Table size={24} head={["Month", "Orders", "Revenue"]} rows={revenue.map((m, i) => ({ key: m.id, cells: [`${m.label} ${m.year}`, counts[i].value, money(m.value)] })).reverse()} /></Card>
        <div>
          <Card title="By service"><Table head={["Service", "Orders", "Revenue"]} rows={byService(orders).map((s) => ({ key: s.key, cells: [<span className="adm-dotted"><i style={{ background: s.colour }} />{s.label}</span>, s.count, money(s.revenue)] }))} /></Card>
          <Card title="Best-selling products"><Table size={10} head={["Product", "Sold", "Revenue"]} rows={[...products].sort(([, a], [, b]) => b.revenue - a.revenue).map(([name, p]) => ({ key: name, cells: [name, p.qty, money(p.revenue)] }))} /></Card>
        </div>
      </div>
    </>
  );
}

// A form that says when it's saved
function Form({ onSave, button, children }) {
  const [state, setState] = useState({});
  const submit = async (e) => {
    e.preventDefault();
    const form = e.currentTarget;
    setState({ busy: true });
    try {
      await onSave(Object.fromEntries(new FormData(form)), form);
      setState({ done: true });
    } catch (err) {
      setState({ error: err.message });
    }
  };
  return <form className="adm-form" onSubmit={submit}>{children}<Problem>{state.error}</Problem>{state.done && <p role="status" className="adm-saved">Saved.</p>}<button className="adm-btn" disabled={state.busy}>{state.busy ? "Saving…" : button}</button></form>;
}

export function Settings() {
  const { user, rename } = useAuth();
  const savePassword = async ({ current, password, again }, form) => {
    if (password !== again) throw new Error("The two new passwords are not the same.");
    await post("/api/auth/password", { current, password });
    form.reset();
  };
  return (
    <>
      <PageHead title="Settings" />
      <div className="adm-row adm-row--half">
        <Card title="Your name">
          <Form button="Save name" onSave={({ name }) => rename(name)}>
            <Field label="Name" name="name" required minLength="2" maxLength="100" autoComplete="name" defaultValue={user.name} />
            <Field label="Email" value={user.email} readOnly />
          </Form>
        </Card>
        <Card title="Change password">
          <Form button="Change password" onSave={savePassword}>
            <Field label="Current password" name="current" type="password" required maxLength="128" autoComplete="current-password" />
            <Field label="New password (8 characters or more)" name="password" type="password" required minLength="8" maxLength="128" autoComplete="new-password" />
            <Field label="New password again" name="again" type="password" required maxLength="128" autoComplete="new-password" />
            <p className="adm-note">You stay logged in here. Every other device is logged out.</p>
          </Form>
        </Card>
      </div>
    </>
  );
}
