import { useLang } from "../lib/lang.jsx";

// "All" is the value that means no filter; only its label is translated. Categories come from the shop as they are.
export default function CategoryChips({ categories, value, onChange }) {
  const { t } = useLang();
  if (categories.length < 2) return null;
  return (
    <div className="filters" role="group" aria-label={t("store.filterBy")}>
      {["All", ...categories].map((c) => (
        <button key={c} type="button" className={"chip" + (c === value ? " is-on" : "")} aria-pressed={c === value} onClick={() => onChange(c)}>{c === "All" ? t("common.all") : c}</button>
      ))}
    </div>
  );
}
