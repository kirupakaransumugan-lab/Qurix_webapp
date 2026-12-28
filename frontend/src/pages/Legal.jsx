import { Link } from "react-router";
import { LEGAL } from "../i18n/legal.js";
import { ADDRESS, BUSINESS, EMAIL, PHONE } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";

// The Privacy Policy, the Terms and Conditions or the Refund Policy, in the chosen language. The text is in i18n/legal.js.
const DOCS = { privacy: "/privacy", terms: "/terms", refund: "/refund-policy" };
export default function Legal({ doc }) {
  const { lang, t } = useLang();
  const page = LEGAL[doc][lang] ?? LEGAL[doc].en;
  const details = { business: BUSINESS, address: ADDRESS[lang] ?? ADDRESS.en, email: EMAIL, phone: PHONE };
  const fill = (text) => text.replace(/\{(\w+)\}/g, (all, name) => details[name] ?? all);
  const paragraphs = (list) => list?.map((text) => <p key={text}>{fill(text)}</p>);
  return (
    <main className="container legal">
      <h1>{page.title}</h1>
      <p className="legal__date">{page.updated}</p>
      {paragraphs(page.intro)}
      {page.sections.map((part) => (
        <section key={part.h}>
          <h2>{part.h}</h2>
          {paragraphs(part.p)}
          {part.list && <ul>{part.list.map((text) => <li key={text}>{fill(text)}</li>)}</ul>}
          {paragraphs(part.p2)}
        </section>
      ))}
      <p className="legal__other">
        {Object.keys(DOCS).filter((other) => other !== doc).map((other) => <Link key={other} to={DOCS[other]}>{t("pages." + other)}</Link>)}
      </p>
    </main>
  );
}
