import { useState } from "react";
import { Link } from "react-router";
import { ago, byMonth, byService, count, isOrder, isProject, revenueOf, serviceOf, sum, trend } from "../../lib/admin.js";
import { useAuth } from "../../lib/auth.jsx";
import { showDate } from "../../lib/projects.js";
import { RevenueChart, ServiceDonut, Spark } from "./charts.jsx";
import { Card, Icon, PageHead, Pill, Table, useAdmin } from "./parts.jsx";

const RED = "#e8323f", PURPLE = "#9a5cf0";

function Stat({ icon, label, total, list, value, colour, to }) {
  const { recent, percent } = trend(list, value);
  return (
    <Link to={to} className="adm-stat">
      <Icon name={icon} />
      <span>{label}<b>{count(total)}</b>
        {percent === null ? <small>{count(recent)} in the last 30 days</small>
          : <small><i className={percent < 0 ? "is-down" : undefined}>{percent < 0 ? "↓ " : "↑ +"}{percent}%</i> vs 30 days before</small>}
      </span>
      <Spark values={byMonth(list, 6, value ?? (() => 1)).map((m) => m.value)} colour={colour} />
    </Link>
  );
}

const ICONS = { order: "products", quote: "quotes", update: "update", customer: "users", billing: "money", access: "settings" };
const Feed = ({ list, by }) => (list.length ? (
  <ul className="adm-feed">
    {list.map((a) => <li key={a.id}><span><Icon name={ICONS[a.kind]} /></span>{a.code ? <Link to={"/admin/jobs/" + a.code}>{a.message}</Link> : <p>{a.message}</p>}{by && a.actor && <small>by {a.actorEmail}</small>}<time dateTime={new Date(a.created * 1000).toISOString()} title={new Date(a.created * 1000).toLocaleString()}>{ago(a.created)}</time></li>)}
  </ul>
) : <p className="adm-empty">New orders, quotes and changes show up here.</p>);

const ViewAll = ({ to }) => <Link to={to} className="adm-all">View all <Icon name="arrow" /></Link>;

export default function Dashboard() {
  const { user } = useAuth();
  const { jobs, people, activity } = useAdmin();
  const [months, setMonths] = useState(6);
  const orders = jobs.filter(isOrder), projects = jobs.filter(isProject);
  return (
    <>
      <header className="adm-welcome">
        <p className="adm-crumb">Admin overview / <b>Dashboard</b></p>
        <h1>Welcome back, <span className="t-grad">{user.name.split(/\s+/)[0]}.</span></h1>
        <p>Manage orders, projects, customers and workshop operations.</p>
      </header>
      <div className="adm-stats">
        <Stat icon="products" label="Total orders" total={orders.length} list={orders} colour={RED} to="/admin/orders" />
        <Stat icon="projects" label="Active projects" total={projects.length} list={projects} colour={PURPLE} to="/admin/projects" />
        <Stat icon="customers" label="Total customers" total={people.length} list={people} colour={RED} to="/admin/customers" />
        <Stat icon="money" label="Revenue (LKR)" total={sum(jobs, revenueOf)} list={jobs} value={revenueOf} colour={PURPLE} to="/admin/reports" />
      </div>
      <div className="adm-row adm-row--charts">
        <Card title="Revenue overview" side={<select aria-label="Months" value={months} onChange={(e) => setMonths(+e.target.value)}><option value="6">Last 6 months</option><option value="12">Last 12 months</option></select>}>
          <RevenueChart months={byMonth(jobs, months, revenueOf)} />
        </Card>
        <Card title="Orders by service"><ServiceDonut services={byService(orders)} /></Card>
        <Card title="Quick actions" className="adm-quick">
          <Link to="/admin/orders/new"><Icon name="plus" />Create new order<Icon name="arrow" /></Link>
          <Link to="/admin/quotes/new"><Icon name="quotes" />Generate quote<Icon name="arrow" /></Link>
          <Link to="/admin/billing/new"><Icon name="money" />Make a bill<Icon name="arrow" /></Link>
          <Link to="/admin/customers/new"><Icon name="addUser" />Add customer<Icon name="arrow" /></Link>
        </Card>
      </div>
      <div className="adm-row adm-row--lists">
        <Card title="Recent orders" side={<ViewAll to="/admin/orders" />}>
          <Table empty="Orders show up here as soon as a customer places one." head={["Order ID", "Customer", "Service", "Status", "Date"]}
            rows={orders.slice(0, 4).map((j) => ({ key: j.code, cells: [<Link to={"/admin/jobs/" + j.code}>{j.code}</Link>, <span className="adm-cut">{j.customer}</span>, serviceOf(j).label, <Pill job={j} />, showDate(j.created)] }))} />
        </Card>
        <Card title="Recent activity" side={<ViewAll to="/admin/activity" />}><Feed list={activity.slice(0, 4)} /></Card>
      </div>
    </>
  );
}

export function Activity() {
  const { activity } = useAdmin();
  return <><PageHead title="Recent activity" /><p className="adm-note">The last 100 things that happened. The email is the admin who did it.</p><Card><Feed list={activity} by /></Card></>;
}
