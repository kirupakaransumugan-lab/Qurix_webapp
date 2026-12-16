import { Link } from "react-router";

export default function Placeholder({ title, note = "This page is being built." }) {
  return (
    <main className="container page">
      <h2>{title}</h2>
      <p className="muted">{note}</p>
      <Link to="/" className="btn btn--grad">Back to home</Link>
    </main>
  );
}
