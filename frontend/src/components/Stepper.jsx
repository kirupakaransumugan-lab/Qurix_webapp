export default function Stepper({ value, onChange, label = "Quantity" }) {
  return (
    <div className="stepper" role="group" aria-label={label}>
      <button type="button" aria-label="Fewer" disabled={value <= 1} onClick={() => onChange(value - 1)}>−</button>
      <output>{value}</output>
      <button type="button" aria-label="More" disabled={value >= 999} onClick={() => onChange(value + 1)}>+</button>
    </div>
  );
}
