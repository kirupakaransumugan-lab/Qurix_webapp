import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";

export default function Placeholder({ title, note }) {
  const { t } = useLang();
  return (
    <main className="container page">
      <h2>{title}</h2>
      <p className="muted">{note ?? t("pages.building")}</p>
      <Link to="/" className="btn btn--grad">{t("common.backHome")}</Link>
    </main>
  );
}
