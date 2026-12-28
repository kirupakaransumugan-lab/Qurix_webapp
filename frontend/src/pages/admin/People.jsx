import { phoneInput, PHONE_EN } from "../../lib/checks.js";
import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router";
import { AREAS, BILLING_ONLY, PERMISSIONS, ROLES, toggle } from "../../lib/access.js";
import { whatsappNumber } from "../../lib/admin.js";
import { post, send } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.jsx";
import { money } from "../../lib/money.js";
import { showDate } from "../../lib/projects.js";
import { JobTable } from "./Jobs.jsx";
import { Card, Field, Icon, PageHead, Problem, Table, useAction, useAdmin } from "./parts.jsx";

export function Customers() {
  const { people, can } = useAdmin();
  return (
    <>
      <PageHead title="Customers">{can("orders.manage") && <Link to="/admin/customers/new" className="adm-btn"><Icon name="plus" />Add customer</Link>}</PageHead>
      <Card>
        <Table empty="Everyone who orders, asks for a quote or registers shows up here." head={["Name", "Phone", "Email", "Jobs", "Revenue", "Since"]}
          rows={people.map((p) => ({ key: p.key, cells: [<Link to={"/admin/customers/" + p.key}>{p.name}</Link>, p.phone ?? "—", p.email ?? "—", p.jobs.length, money(p.spent), showDate(p.created)] }))} />
      </Card>
    </>
  );
}

export function Customer() {
  const { key } = useParams();
  const { people, can } = useAdmin();
  const person = people.find((p) => p.key === key);
  const back = ["/admin/customers", "Customers"];
  if (!person) return <><PageHead title="Not found" back={back} /><p className="adm-empty">This customer doesn't exist.</p></>;
  const facts = [["Phone", person.phone], ["Email", person.email], ["Account", person.registered ? "Registered on the website" : "No account"], ["Revenue", money(person.spent)], ["Customer since", showDate(person.created)], ["Note", person.note]];
  return (
    <>
      <PageHead title={person.name} back={back}>
        {can("orders.manage") && <Link to={"/admin/orders/new?customer=" + key} className="adm-btn">New order</Link>}
        {can("orders.manage") && <Link to={"/admin/quotes/new?customer=" + key} className="adm-btn adm-btn--line">New quote</Link>}
        {person.phone && <a href={"https://wa.me/" + whatsappNumber(person.phone)} target="_blank" rel="noopener" className="adm-btn adm-btn--line">WhatsApp</a>}
      </PageHead>
      <Card><dl className="adm-facts">{facts.filter(([, v]) => v).map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl></Card>
      <Card title="Orders and quotes"><JobTable jobs={person.jobs} empty="Nothing yet." /></Card>
    </>
  );
}

export function NewCustomer() {
  const go = useNavigate();
  const { busy, error, run } = useAction();
  const submit = async (e) => {
    e.preventDefault();
    const fields = Object.fromEntries(new FormData(e.currentTarget));
    if (await run(() => post("/api/admin/customers", fields))) go("/admin/customers");
  };
  return (
    <>
      <PageHead title="Add customer" back={["/admin/customers", "Customers"]} />
      <Card>
        <form className="adm-form" onSubmit={submit}>
          <Field label="Name" name="name" required minLength="2" maxLength="100" autoComplete="off" />
          <Field label="Phone" name="phone" required {...phoneInput(PHONE_EN)} autoComplete="off" />
          <Field label="Email (optional)" name="email" type="email" maxLength="254" autoComplete="off" />
          <Field label="Note (optional, only admins see it)"><textarea name="note" rows="3" maxLength="1000" /></Field>
          <Problem>{error}</Problem>
          <button className="adm-btn" disabled={busy}>{busy ? "Saving…" : "Add customer"}</button>
        </form>
      </Card>
    </>
  );
}

export function Users() {
  const { user: me } = useAuth();
  const { users } = useAdmin();
  return (
    <>
      <PageHead title="Users" />
      <p className="adm-note">People who can log in. New accounts always start as customers. Click someone to make them a 2nd admin and choose what they can do.</p>
      <Card>
        <Table head={["Name", "Email", "Role", "Can do", "Registered", ""]}
          rows={users.map((u) => ({ key: u.id, cells: [<Link to={"/admin/users/" + u.id}>{u.name}</Link>, u.email, <Role role={u.role} />, u.role === "admin" ? "Everything" : u.role === "staff" ? `${u.permissions.length} of ${PERMISSIONS.length} things` : "—", showDate(u.created),
            u.id === me.id ? "You" : <Link to={"/admin/users/" + u.id} className="adm-btn adm-btn--line">Manage access</Link>] }))} />
      </Card>
    </>
  );
}

const Role = ({ role }) => <span className={"adm-pill is-" + ROLES[role][1]}>{ROLES[role][0]}</span>;
const CHOICES = [["user", "Customer", "Can't open the admin panel."], ["staff", "2nd admin", "Can do only what you tick below."], ["admin", "Main admin", "Can do everything, also give others access."]];

export function User() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { users } = useAdmin();
  const person = users.find((u) => String(u.id) === id);
  const back = ["/admin/users", "Users"];
  if (!person) return <><PageHead title="Not found" back={back} /><p className="adm-empty">This user doesn't exist.</p></>;
  return (
    <>
      <PageHead title={person.name} back={back}><Role role={person.role} /></PageHead>
      <p className="adm-note">{person.email} · registered {showDate(person.created)}</p>
      {person.id === me.id ? <Card><p className="adm-empty">This is you. Nobody can change their own access; another main admin can.</p></Card> : <AccessForm key={person.id} person={person} />}
    </>
  );
}

function AccessForm({ person }) {
  const { busy, error, run } = useAction();
  const [role, setRole] = useState(person.role);
  const [ticked, setTicked] = useState(person.permissions);
  const [password, setPassword] = useState("");
  const [saved, setSaved] = useState(false);
  const edit = (set) => (value) => { setSaved(false); set(value); };
  const choose = (next) => { edit(setRole)(next); if (next === "staff" && !ticked.length) setTicked(BILLING_ONLY); };
  const same = role === person.role && (role !== "staff" || (ticked.length === person.permissions.length && ticked.every((k) => person.permissions.includes(k))));
  const submit = async (e) => {
    e.preventDefault();
    const done = await run(() => send("PATCH", "/api/admin/users/" + person.id, { role, password, ...(role === "staff" && { permissions: ticked }) }));
    setPassword("");
    setSaved(done);
  };
  return (
    <form className="adm-access" onSubmit={submit}>
      <Card title="Role">
        <div className="adm-roles" role="radiogroup" aria-label="Role">
          {CHOICES.map(([key, label, about]) => <label key={key}><input type="radio" name="role" checked={role === key} onChange={() => choose(key)} /><span><b>{label}</b><small>{about}</small></span></label>)}
        </div>
      </Card>
      {role === "staff" && (
        <Card title={`What can ${person.name.split(/\s+/)[0]} do?`} side={<button type="button" className="adm-all" onClick={() => edit(setTicked)(BILLING_ONLY)}>Billing only</button>}>
          {AREAS.map(([area, list]) => (
            <fieldset key={area}>
              <legend>{area}</legend>
              <div className="adm-perms">{list.map(([key, label, about]) => <label key={key}><input type="checkbox" checked={ticked.includes(key)} onChange={() => edit(setTicked)(toggle(ticked, key))} /><span><b>{label}</b><small>{about}</small></span></label>)}</div>
            </fieldset>
          ))}
          <p className="adm-note">A 2nd admin can never open Users, Reports or the activity log, or give anyone access.</p>
        </Card>
      )}
      {role === "admin" && person.role !== "admin" && <Card><p className="adm-note adm-warn">A main admin sees every order, customer and payment, and can remove other admins. Give this only to someone you fully trust.</p></Card>}
      <Card title="Confirm it's you">
        <div className="adm-form">
          <input type="text" autoComplete="username" value="" readOnly hidden />
          <Field label="Your own password" type="password" autoComplete="current-password" required maxLength="128" value={password} onChange={(e) => edit(setPassword)(e.target.value)} />
          <p className="adm-note">Saving logs {person.name.split(/\s+/)[0]} out everywhere. The new access starts when they log in again.</p>
          <Problem>{error}</Problem>
          {saved && <p role="status" className="adm-saved">Saved.</p>}
          <button className="adm-btn" disabled={busy || same || (role === "staff" && !ticked.length)}>{busy ? "Saving…" : "Save access"}</button>
        </div>
      </Card>
    </form>
  );
}
