import { Link, useNavigate, useParams } from "react-router";
import { whatsappNumber } from "../../lib/admin.js";
import { post, send } from "../../lib/api.js";
import { useAuth } from "../../lib/auth.jsx";
import { money } from "../../lib/money.js";
import { showDate } from "../../lib/projects.js";
import { JobTable } from "./Jobs.jsx";
import { Card, Field, Icon, PageHead, Problem, Table, useAction, useAdmin } from "./parts.jsx";

export function Customers() {
  const { people } = useAdmin();
  return (
    <>
      <PageHead title="Customers"><Link to="/admin/customers/new" className="adm-btn"><Icon name="plus" />Add customer</Link></PageHead>
      <Card>
        <Table empty="Everyone who orders, asks for a quote or registers shows up here." head={["Name", "Phone", "Email", "Jobs", "Revenue", "Since"]}
          rows={people.map((p) => ({ key: p.key, cells: [<Link to={"/admin/customers/" + p.key}>{p.name}</Link>, p.phone ?? "—", p.email ?? "—", p.jobs.length, money(p.spent), showDate(p.created)] }))} />
      </Card>
    </>
  );
}

export function Customer() {
  const { key } = useParams();
  const { people } = useAdmin();
  const person = people.find((p) => p.key === key);
  const back = ["/admin/customers", "Customers"];
  if (!person) return <><PageHead title="Not found" back={back} /><p className="adm-empty">This customer doesn't exist.</p></>;
  const facts = [["Phone", person.phone], ["Email", person.email], ["Account", person.registered ? "Registered on the website" : "No account"], ["Revenue", money(person.spent)], ["Customer since", showDate(person.created)], ["Note", person.note]];
  return (
    <>
      <PageHead title={person.name} back={back}>
        <Link to={"/admin/orders/new?customer=" + key} className="adm-btn">New order</Link>
        <Link to={"/admin/quotes/new?customer=" + key} className="adm-btn adm-btn--line">New quote</Link>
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
          <Field label="Phone" name="phone" type="tel" required maxLength="20" autoComplete="off" />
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
  const { busy, error, run } = useAction();
  const setRole = (u, role) => {
    if (role === "admin" && !window.confirm(`Make ${u.name} (${u.email}) an admin? They will see every order and customer, and can change everything here.`)) return;
    run(() => send("PATCH", "/api/admin/users/" + u.id, { role }));
  };
  return (
    <>
      <PageHead title="Users" />
      <p className="adm-note">People who can log in. New accounts always start as customers.</p>
      <Problem>{error}</Problem>
      <Card>
        <Table head={["Name", "Email", "Role", "Registered", ""]}
          rows={users.map((u) => ({ key: u.id, cells: [u.name, u.email, <span className={"adm-pill is-" + (u.role === "admin" ? "violet" : "grey")}>{u.role === "admin" ? "Admin" : "Customer"}</span>, showDate(u.created),
            u.id === me.id ? "You" : <button type="button" className="adm-btn adm-btn--line" disabled={busy} onClick={() => setRole(u, u.role === "admin" ? "user" : "admin")}>{u.role === "admin" ? "Remove admin" : "Make admin"}</button>] }))} />
      </Card>
    </>
  );
}
