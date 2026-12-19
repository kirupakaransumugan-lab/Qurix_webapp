// Small pieces shared by the admin pages
import { useCallback, useRef, useState } from "react";
import { Link, useOutletContext } from "react-router";
import { statusLabel, TONES } from "../../lib/admin.js";

const PATHS = {
  home: "M3 11 12 3l9 8M5.500 9.500V21h13V9.500M9.500 21v-6h5v6",
  orders: "M4 4h16v17H4zM8 4V2.500M16 4V2.500M8.500 9a3.500 3.500 0 0 0 7 0",
  projects: "M3 6V4h6l2 2h10v14H3zM3 9.500h18",
  quotes: "M5 3h10l4 4v14H5zM14.500 3v4.500H19M8.500 12h7M8.500 15.500h5",
  customers: "M9 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2 20.500a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 7.500M18 14.500a7 7 0 0 1 4 6",
  services: "M14.500 6.500a4 4 0 0 1 5-5L17 4l.5 2.500L20 7l2.500-2.500a4 4 0 0 1-5 5L8 19a2.500 2.500 0 0 1-3.500-3.500z",
  products: "M12 2.500 21 7v10l-9 4.500L3 17V7zM3 7l9 4.500L21 7M12 11.500v10",
  users: "M12 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M4.500 21a7.500 7.500 0 0 1 15 0",
  reports: "M3 3v18h18M8 17v-5M12.500 17V8M17 17v-7",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 9.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5M9 19.500a2.500 2.500 0 1 0 0-5 2.500 2.500 0 0 0 0 5",
  money: "M15 8c0 1.700-2.700 3-6 3S3 9.700 3 8s2.700-3 6-3 6 1.300 6 3M3 8v8c0 1.700 2.700 3 6 3 1.200 0 2.300-.2 3.300-.5M3 12c0 1.700 2.700 3 6 3M15 8v3M21 13.500c0 1.400-2.200 2.500-4.500 2.500S12 14.900 12 13.500 14.200 11 16.500 11s4.500 1.100 4.500 2.500M12 13.500v5c0 1.400 2.200 2.500 4.500 2.500s4.500-1.100 4.500-2.500v-5",
  search: "M10.500 17.500a7 7 0 1 0 0-14 7 7 0 0 0 0 14M15.500 15.500 21 21",
  bell: "M5.500 17h13c-1.300-1.500-1.500-3-1.500-6a5 5 0 0 0-10 0c0 3-.2 4.500-1.500 6M10 20.500h4",
  plus: "M12 4v16M4 12h16", arrow: "M4 12h16M14 6l6 6-6 6", down: "m6 9 6 6 6-6", menu: "M3 6h18M3 12h18M3 18h18",
  update: "M20 8a8.500 8.500 0 0 0-15-1.500M4 3v4h4M4 16a8.500 8.500 0 0 0 15 1.500M20 21v-4h-4",
  tag: "M3 12V4h8l10 10-8 8zM7.500 8.500h.01",
  image: "M4 5h16v14H4zM4 16l5-5 4 4 3-3 4 4M15.500 9.500h.01", check: "m5 12 5 5 9-10", close: "M6 6l12 12M18 6 6 18",
  addUser: "M10 11.500a4 4 0 1 0 0-8 4 4 0 0 0 0 8M2.500 21a7.500 7.500 0 0 1 13-5M19 14v7M15.500 17.500h7",
};
export const Icon = ({ name }) => <svg viewBox="0 0 24 24" aria-hidden="true"><path d={PATHS[name]} /></svg>;

export const useAdmin = () => useOutletContext();

// Runs a change on the server, then loads the fresh data. Shows what went wrong.
export function useAction() {
  const { reload } = useAdmin();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const running = useRef(false);
  const run = useCallback(async (change) => {
    if (running.current) return false;
    running.current = true;
    setBusy(true);
    setError("");
    try {
      await change();
      await reload();
      return true;
    } catch (err) {
      setError(err.message);
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, [reload]);
  return { busy, error, run };
}

export const Problem = ({ children }) => (children ? <p className="form-error" role="alert">{children}</p> : null);
export const Pill = ({ job }) => <span className={"adm-pill is-" + TONES[job.status]}>{statusLabel(job)}</span>;

export function PageHead({ title, back, children }) {
  return (
    <header className="adm-head">
      <p className="adm-crumb"><Link to="/admin">Admin overview</Link> / {back && <><Link to={back[0]}>{back[1]}</Link> / </>}<b>{title}</b></p>
      <div><h1>{title}</h1>{children && <div className="adm-head__side">{children}</div>}</div>
    </header>
  );
}

export function Card({ title, side, className = "", children }) {
  return <section className={"adm-card " + className}>{title && <header><h2>{title}</h2>{side}</header>}{children}</section>;
}

// rows: [{ key, cells }]
export function Table({ head, rows, empty = "Nothing here yet.", size = 20 }) {
  const [wanted, setWanted] = useState(1);
  const pages = Math.max(1, Math.ceil(rows.length / size)), page = Math.min(wanted, pages);
  if (!rows.length) return <p className="adm-empty">{empty}</p>;
  return (
    <>
      <div className="adm-scroll">
        <table className="adm-table">
          <thead><tr>{head.map((h, i) => <th key={i} scope="col">{h}</th>)}</tr></thead>
          <tbody>{rows.slice((page - 1) * size, page * size).map((r) => <tr key={r.key}>{r.cells.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
        </table>
      </div>
      {pages > 1 && (
        <nav className="adm-pages" aria-label="Pages">
          <button type="button" disabled={page === 1} onClick={() => setWanted(page - 1)}>Previous</button>
          <span>{page} of {pages}</span>
          <button type="button" disabled={page === pages} onClick={() => setWanted(page + 1)}>Next</button>
        </nav>
      )}
    </>
  );
}

export const Field = ({ label, children, ...input }) => <label className="adm-field"><span>{label}</span>{children ?? <input {...input} />}</label>;
