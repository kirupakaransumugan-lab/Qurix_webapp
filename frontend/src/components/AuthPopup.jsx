import { useEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "../lib/auth.jsx";
import { useLang } from "../lib/lang.jsx";

const Icon = ({ children }) => <svg viewBox="0 0 24 24" aria-hidden="true">{children}</svg>;
const USER = <><circle cx="12" cy="8" r="4.2" /><path d="M4.5 20.5a7.5 7.5 0 0 1 15 0" /></>;
const MAIL = <path d="M3 5.5h18v13H3zM3.5 6l8.5 7 8.5-7" />;
const LOCK = <><rect x="4.5" y="10.5" width="15" height="10" rx="2" /><path d="M8 10.5V7a4 4 0 0 1 8 0v3.5M12 14.5v2" /></>;
const KEYPAD = <><rect x="3.5" y="6.5" width="17" height="11" rx="2" /><path d="M7.5 12h.01M10.5 12h.01M13.5 12h.01M16.5 12h.01" strokeWidth="2.4" strokeLinecap="round" /></>;
const GOOGLE = (
  <svg viewBox="0 0 24 24" aria-hidden="true" stroke="none"><path fill="#4285F4" d="M22.5 12.3c0-.8-.1-1.5-.2-2.3H12v4.3h5.9a5 5 0 0 1-2.2 3.3v2.8h3.6c2-1.900 3.200-4.700 3.200-8.100z" /><path fill="#34A853" d="M12 23c3 0 5.500-1 7.300-2.600l-3.600-2.800c-1 .7-2.200 1.100-3.700 1.100-2.900 0-5.300-1.900-6.200-4.500H2.200V17A11 11 0 0 0 12 23z" /><path fill="#FBBC05" d="M5.800 14.200a6.600 6.600 0 0 1 0-4.300V7H2.200a11 11 0 0 0 0 10z" /><path fill="#EA4335" d="M12 5.400c1.600 0 3.100.6 4.200 1.600l3.200-3.100A11 11 0 0 0 2.200 7l3.600 2.900C6.700 7.300 9.100 5.400 12 5.400z" /></svg>
);
const RESEND_AFTER = 60;   // seconds; the server refuses a second email sooner anyway

// Google's own button script, fetched only when someone opens this popup, and only once
let googleScript;
const loadGoogle = () => (googleScript ??= new Promise((done, fail) => {
  const script = Object.assign(document.createElement("script"), { src: "https://accounts.google.com/gsi/client", async: true });
  script.onload = done;
  script.onerror = () => { googleScript = undefined; fail(); };
  document.head.append(script);
}));
let settings;   // { google: client id or null }, from the server
const loadSettings = () => (settings ??= fetch("/api/auth/config").then((r) => (r.ok ? r.json() : {})).catch(() => { settings = undefined; return {}; }));

// The real Google button once the server has a Google client id; until then a greyed-out one
function GoogleButton({ registering, onAnswer, onError }) {
  const { google } = useAuth();
  const { lang } = useLang();
  const box = useRef(null);
  const [off, setOff] = useState(false);

  useEffect(() => {
    let gone = false;
    loadSettings()
      .then(({ google: clientId }) => {
        if (!clientId) throw new Error("off");
        return loadGoogle().then(() => {
          if (gone) return;
          window.google.accounts.id.initialize({
            client_id: clientId,
            context: registering ? "signup" : "signin",
            callback: ({ credential }) => google(credential).then(onAnswer, (err) => onError(err.message)),
          });
          window.google.accounts.id.renderButton(box.current, {
            theme: "filled_black", size: "large", shape: "pill", text: registering ? "signup_with" : "continue_with",
            width: Math.min(box.current.offsetWidth || 240, 400), locale: lang,
          });
        });
      })
      .catch(() => { if (!gone) setOff(true); });
    return () => { gone = true; };
  }, []);   // once per popup

  return off ? <button type="button" disabled>{GOOGLE}Google</button> : <div ref={box} className="auth__google" />;
}

// After the password (or Google, for admins): the 6-digit code from the email
// reset: the code comes with a new password ("Forgot password?")
function CodeStep({ sent, reset, onAnswer, onBack }) {
  const { enterCode, resendCode, resetPassword } = useAuth();
  const { t } = useLang();
  const [to, setTo] = useState(sent.to);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [wait, setWait] = useState(RESEND_AFTER);

  useEffect(() => {
    if (wait <= 0) return;
    const tick = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(tick);
  }, [wait]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    const { code, remember, password, confirm } = Object.fromEntries(new FormData(e.currentTarget));
    if (reset && password !== confirm) return setError(t("auth.mismatch"));
    setBusy(true);
    setError("");
    setNote("");
    try {
      onAnswer(await (reset ? resetPassword(code.trim(), password) : enterCode(code.trim(), remember === "on")));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const again = async () => {
    setError("");
    setNote("");
    try {
      setTo((await resendCode()).to);
      setNote(t("auth.resent"));
      setWait(RESEND_AFTER);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <>
      <p className="auth__tag">{t("auth.tag")}</p>
      <h2 id="authTitle">{t("auth.codeA")}<b>{t("auth.codeB")}</b></h2>
      <p className="auth__sub">{t(reset ? "auth.resetSent" : "auth.codeSent", { to, minutes: sent.minutes })}</p>
      <form onSubmit={submit}>
        <Field icon={KEYPAD} label={t("auth.code")} name="code" inputMode="numeric" autoComplete="one-time-code" pattern="[0-9]{6}" minLength="6" maxLength="6" autoFocus />
        {reset && (
          <>
            <Field icon={LOCK} label={t("auth.newPassword")} name="password" type="password" autoComplete="new-password" minLength="8" maxLength="128" />
            <Field icon={LOCK} label={t("auth.confirm")} name="confirm" type="password" autoComplete="new-password" maxLength="128" />
          </>
        )}
        {sent.remember && (
          <label className="auth__terms">
            <input type="checkbox" name="remember" />
            <span>{t("auth.remember")}</span>
          </label>
        )}
        {error && <p className="form-error" role="alert">{error}</p>}
        {note && <p className="auth__note" role="status">{note}</p>}
        <button type="submit" className="auth__go" disabled={busy}>
          {busy ? t("auth.wait") : <>{t(reset ? "auth.savePassword" : "auth.verify")} <Icon><path d="M4 12h16M14 6l6 6-6 6" /></Icon></>}
        </button>
      </form>
      <p className="auth__swap">
        {wait > 0 ? <span className="auth__wait">{t("auth.resendIn", { s: wait })}</span> : <button type="button" onClick={again}>{t("auth.resend")}</button>}
        <span aria-hidden="true"> · </span>
        <button type="button" onClick={onBack}>{t("auth.back")}</button>
      </p>
      <p className="auth__soon">{t("auth.spam")}</p>
    </>
  );
}

function Field({ icon, label, type = "text", ...input }) {
  const { t } = useLang();
  const [shown, setShown] = useState(false);
  const secret = type === "password";
  return (
    <div className="auth-field">
      <Icon>{icon}</Icon>
      <input type={secret && shown ? "text" : type} placeholder={label} aria-label={label} required {...input} />
      {secret && (
        <button type="button" aria-label={t("auth.show", { what: label.toLowerCase() })} aria-pressed={shown} onClick={() => setShown(!shown)}>
          <Icon><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="2.8" />{!shown && <path d="M4.5 4.5l15 15" />}</Icon>
        </button>
      )}
    </div>
  );
}

function AuthForm({ registering }) {
  const { register, login, forgot, setPopup } = useAuth();
  const { t } = useLang();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(null);   // { to, minutes, remember } once a code has been emailed
  const [forgetting, setForgetting] = useState(false);   // "Forgot password?": email, then code + new password

  // The server answers { user } (logged in) or { code: "sent" } (the code step comes next)
  const answered = (got) => {
    if (got.code === "sent") {
      setSending(false);
      return setSent(got);
    }
    setPopup(null);
    if (!/^\/(account|admin)/.test(pathname)) navigate(got.user.role !== "user" ? "/admin" : "/account");   // a link to one order still opens that order
  };

  const submit = async (e) => {
    e.preventDefault();
    if (sending) return;
    const { confirm, terms, ...fields } = Object.fromEntries(new FormData(e.currentTarget));
    if (registering && fields.password !== confirm) return setError(t("auth.mismatch"));
    setSending(true);
    setError("");
    try {
      answered(await (forgetting ? forgot(fields.email) : registering ? register({ ...fields, terms: terms === "on" }) : login(fields)));
    } catch (err) {
      setError(err.message);
      setSending(false);
    }
  };

  const back = () => { setSent(null); setForgetting(false); setError(""); };
  if (sent) return <CodeStep sent={sent} reset={forgetting} onAnswer={answered} onBack={back} />;
  if (forgetting) {
    return (
      <>
        <p className="auth__tag">{t("auth.tag")}</p>
        <h2 id="authTitle">{t("auth.forgotA")}<b>{t("auth.forgotB")}</b></h2>
        <p className="auth__sub">{t("auth.forgotSub")}</p>
        <form onSubmit={submit}>
          <Field icon={MAIL} label={t("auth.email")} name="email" type="email" autoComplete="email" maxLength="254" autoFocus />
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="auth__go" disabled={sending}>
            {sending ? t("auth.wait") : <>{t("auth.sendCode")} <Icon><path d="M4 12h16M14 6l6 6-6 6" /></Icon></>}
          </button>
        </form>
        <p className="auth__swap"><button type="button" onClick={back}>{t("auth.back")}</button></p>
      </>
    );
  }

  return (
    <>
        {/* LOGO: put the new logo here, e.g. <img className="auth__logo" src="/media/logo.svg" alt="Qurix" /> */}
        <p className="auth__tag">{t("auth.tag")}</p>
        <h2 id="authTitle">{registering ? <>{t("auth.createA")}<b>{t("auth.createB")}</b>{t("auth.createC")}</> : <>{t("auth.welcomeA")}<b>{t("auth.welcomeB")}</b></>}</h2>
        <p className="auth__sub">{t(registering ? "auth.joinSub" : "auth.loginSub")}</p>

        <form onSubmit={submit}>
          {registering && <Field icon={USER} label={t("auth.fullName")} name="name" autoComplete="name" minLength="2" maxLength="100" />}
          <Field icon={MAIL} label={t("auth.email")} name="email" type="email" autoComplete="email" maxLength="254" />
          <Field icon={LOCK} label={t("auth.password")} name="password" type="password" autoComplete={registering ? "new-password" : "current-password"} minLength={registering ? 8 : undefined} maxLength="128" />
          {!registering && <button type="button" className="auth__forgot" onClick={() => { setError(""); setForgetting(true); }}>{t("auth.forgot")}</button>}
          {registering && (
            <>
              <Field icon={LOCK} label={t("auth.confirm")} name="confirm" type="password" autoComplete="new-password" maxLength="128" />
              <label className="auth__terms">
                <input type="checkbox" name="terms" required />
                <span>{t("auth.agreeA")}<Link to="/terms" target="_blank">{t("auth.terms")}</Link>{t("auth.agreeB")}<Link to="/privacy" target="_blank">{t("auth.privacy")}</Link>{t("auth.agreeC")}</span>
              </label>
            </>
          )}
          {error && <p className="form-error" role="alert">{error}</p>}
          <button type="submit" className="auth__go" disabled={sending}>
            {sending ? t("auth.wait") : <>{t(registering ? "auth.create" : "auth.login")} <Icon><path d="M4 12h16M14 6l6 6-6 6" /></Icon></>}
          </button>
        </form>

        <p className="auth__or">{t(registering ? "auth.orSignUp" : "auth.orLogIn")}</p>
        <div className="auth__others">
          <GoogleButton registering={registering} onAnswer={answered} onError={setError} />
          {/* Off until a GitHub app exists */}
          <button type="button" disabled title={t("auth.soon")}>
            <svg viewBox="0 0 24 24" aria-hidden="true" stroke="none" fill="currentColor"><path d="M12 1.500a10.500 10.500 0 0 0-3.300 20.500c.5.1.7-.2.7-.5v-1.800c-2.900.6-3.500-1.400-3.500-1.400-.5-1.200-1.200-1.500-1.200-1.500-1-.7.1-.7.1-.7 1 .1 1.600 1.100 1.600 1.100.9 1.600 2.500 1.100 3.100.9.1-.7.4-1.100.7-1.400-2.300-.3-4.800-1.200-4.800-5.200 0-1.100.4-2.100 1.100-2.800-.1-.3-.5-1.300.1-2.800 0 0 .9-.3 2.900 1.100a10 10 0 0 1 5.200 0c2-1.400 2.900-1.100 2.900-1.100.6 1.500.2 2.500.1 2.800.7.7 1.100 1.700 1.100 2.800 0 4-2.500 4.900-4.800 5.200.4.300.7 1 .7 1.900v2.900c0 .3.200.6.7.5A10.500 10.500 0 0 0 12 1.500z" /></svg>
            GitHub
          </button>
        </div>
        <p className="auth__soon">{t("auth.googleAgreeA")}<Link to="/terms" target="_blank">{t("auth.terms")}</Link>{t("auth.agreeB")}<Link to="/privacy" target="_blank">{t("auth.privacy")}</Link>{t("auth.googleAgreeB")}</p>
        <p className="auth__swap">{registering ? <>{t("auth.haveAccount")}<button type="button" onClick={() => setPopup("login")}>{t("auth.login")}</button></> : <>{t("auth.newHere")}<button type="button" onClick={() => setPopup("register")}>{t("auth.createLink")}</button></>}</p>
    </>
  );
}

// Login and register in one popup. Open it from anywhere: setPopup("login") or setPopup("register")
export default function AuthPopup() {
  const { popup, setPopup } = useAuth();
  const { t } = useLang();
  const dialog = useRef(null);
  const open = popup !== null;

  useEffect(() => {
    if (open) {
      dialog.current.showModal();
      dialog.current.scrollTop = 0; // it remembers the last scroll otherwise
    } else dialog.current.close();
  }, [open]);

  return (
    // a press on the dark area around the card lands on the dialog itself
    <dialog ref={dialog} className="auth" aria-labelledby="authTitle" onClose={() => setPopup(null)} onMouseDown={(e) => { if (e.target === e.currentTarget) setPopup(null); }}>
      {open && (
        <div className="auth__card">
          <AuthForm key={popup} registering={popup === "register"} />
          {/* last, so the popup opens with the cursor in the first field */}
          <button type="button" className="auth__close" aria-label={t("common.close")} onClick={() => setPopup(null)}><Icon><path d="M6 6l12 12M18 6 6 18" /></Icon></button>
        </div>
      )}
    </dialog>
  );
}
