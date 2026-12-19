import { useLang } from "../lib/lang.jsx";

export default function Stepper({ value, onChange, label }) {
  const { t } = useLang();
  return (
    <div className="stepper" role="group" aria-label={label ?? t("common.quantity")}>
      <button type="button" aria-label={t("common.fewer")} disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label={t("common.more")} disabled={value >= 999} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
