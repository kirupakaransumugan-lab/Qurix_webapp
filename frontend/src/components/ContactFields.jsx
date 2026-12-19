import { useLang } from "../lib/lang.jsx";

// Name and phone, as used by the cart and the quote form
export default function ContactFields() {
  const { t } = useLang();
  return (
    <div className="contact-fields">
      <label className="input"><span className="field__l">{t("common.yourName")}</span><input name="name" autoComplete="name" required minLength="2" maxLength="100" /></label>
      <label className="input"><span className="field__l">{t("common.phone")}</span><input name="phone" type="tel" autoComplete="tel" required maxLength="20" placeholder="07X XXX XXXX" /></label>
    </div>
  );
}
