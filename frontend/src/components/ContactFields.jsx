import { useLang } from "../lib/lang.jsx";
import { nameInput, phoneInput } from "../lib/checks.js";

// Name and phone, as used by the cart and the quote form. The browser stops letters in the phone
// number and numbers in the name; the server checks both again.
export default function ContactFields({ defaultName = "" }) {
  const { t } = useLang();
  const phoneMsg = (p) => p ? t(`checks.phone_${p}`) : "";
  const nameMsg = (p) => p ? t("checks.name") : "";
  return (
    <div className="contact-fields">
      <label className="input"><span className="field__l">{t("common.yourName")}</span><input name="name" autoComplete="name" required minLength="2" maxLength="100" defaultValue={defaultName} {...nameInput(nameMsg)} /></label>
      <label className="input"><span className="field__l">{t("common.phone")}</span><input name="phone" required {...phoneInput(phoneMsg)} /></label>
    </div>
  );
}
