export default function CategoryChips({ categories, value, onChange }) {
  if (categories.length < 2) return null;
  return (
    <div className="filters" role="group" aria-label="Filter by category">
      {["All", ...categories].map((c) => (
        <button key={c} type="button" className={"chip" + (c === value ? " is-on" : "")} aria-pressed={c === value} onClick={() => onChange(c)}>{c}</button>
      ))}
    </div>
  );
}
