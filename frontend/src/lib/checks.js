// Browser-side copies of the server's phone and name rules (backend/app/validation.py).
// They only give a quick, friendly message: the server checks everything again.

const PHONE_CHARS = /[^0-9+ ()-]/g;
export const cleanPhone = (v) => v.replace(PHONE_CHARS, "");

// "" when the number is fine, otherwise "chars" (letters or symbols) or "format"
export function phoneProblem(value) {
  const t = value.trim();
  if (!t) return "";                      // "required" handles empty fields
  if (!/^\+?[0-9(][0-9 ()-]*$/.test(t)) return "chars";
  const d = t.replace(/[^0-9]/g, "");
  const sriLankan = (d.length === 10 && d[0] === "0" && d[1] !== "0") || (d.length === 11 && d.startsWith("94") && d[2] !== "0");
  const foreign = t.startsWith("+") && !d.startsWith("94") && d.length >= 8 && d.length <= 15;
  return sriLankan || foreign ? "" : "format";
}

export function nameProblem(value) {
  const t = value.trim();
  if (!t) return "";
  const ok = /^[\p{L}\p{M} .'\-&(),]+$/u.test(t) && (t.match(/\p{L}/gu) || []).length >= 2;
  return ok ? "" : "chars";
}

// Spread onto an <input>: drops letters as they're typed and sets the browser's own error bubble
export function phoneInput(message) {
  return {
    type: "tel", inputMode: "tel", autoComplete: "tel", maxLength: 20, placeholder: "07X XXX XXXX",
    onInput: (e) => {
      const el = e.currentTarget;
      const clean = cleanPhone(el.value);
      if (clean !== el.value) el.value = clean;
      el.setCustomValidity(message(phoneProblem(clean)));
    },
    onBlur: (e) => { if (e.currentTarget.value) e.currentTarget.reportValidity(); },
  };
}

export function nameInput(message) {
  return {
    onInput: (e) => e.currentTarget.setCustomValidity(message(nameProblem(e.currentTarget.value))),
  };
}

// English messages for the admin pages, which aren't translated
export const PHONE_EN = (p) => p === "chars" ? "Use only numbers, for example 077 123 4567." : p ? "Check the number, for example 077 123 4567 or +94 77 123 4567." : "";
