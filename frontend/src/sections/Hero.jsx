import { useEffect, useRef } from "react";
import { Link } from "react-router";
import { useLang } from "../lib/lang.jsx";
import { initQurix3D } from "../lib/qurix3d.js";
import { FACEBOOK_URL, MAPS_URL } from "../lib/contact.js";
import { FacebookIcon, PinIcon } from "../components/SocialIcons.jsx";

// The words are in i18n/strings.js (hero). The marquee scrolls in about 4 s per word: change its speed in style.css with the list.

export default function Hero({ revealed, onReady, className = "" }) {
  const { lang, t } = useLang();
  const hero = useRef(null);
  const scene = useRef(null);

  useEffect(() => {
    scene.current = initQurix3D(hero.current, onReady);
    return () => { scene.current.destroy(); scene.current = null; };
  }, [onReady]);

  // Runs after the effect above, so the scene exists by now.
  useEffect(() => { if (revealed) scene.current?.reveal(); }, [revealed]);
  useEffect(() => { scene.current?.setWords(t("hero.captions"), t("hero.dot"), t("hero.canvas")); }, [lang, t, onReady]);   // onReady: a new scene needs them too

  // qurix3d.js adds the canvas and drives the mode buttons' classes itself.
  return (
    <section className={("hero " + className).trim()} id="hero" ref={hero}>
      <div className="hero__fallback" aria-hidden="true">qurix</div>
      <span className="hero__dot" id="heroDot" aria-hidden="true"><b>{t("hero.dot")[0]}</b></span>

      <div className="hero__head reveal">
        <h1 className="hero__title">{t("hero.title")}</h1>
        <p className="hero__sub">{t("hero.sub")}</p>
        <div className="hero__social">
          <a href={FACEBOOK_URL} target="_blank" rel="noopener" className="hero__fb" aria-label={t("hero.facebook")} title={t("hero.facebook")}><FacebookIcon /></a>
          <a href={MAPS_URL} target="_blank" rel="noopener" className="hero__place" aria-label={t("hero.map")} title={t("hero.map")}><PinIcon />{t("hero.place")}</a>
        </div>
      </div>

      <div className="hero__modes" id="heroModes" aria-label={t("hero.modesLabel")}>
        <div className="hero__mode-row">
          {t("hero.modes").map((m, i) => (
            <button key={i} type="button" className="mode" data-mode={i}><i>{"0" + i}</i>{m}<span className="mode__bar"><i /></span></button>
          ))}
        </div>
        <p className="hero__mode-cap" id="modeCap" aria-live="polite" />
      </div>

      <div className="hero__strip">
        <Link to="/#reviews" className="hero__friends">{t("hero.friends")} <span>4.5★</span></Link>
        <div className="hero__marquee" aria-hidden="true">
          <div className="hero__track">{[...t("hero.marquee"), ...t("hero.marquee")].map((m, i) => <span key={i}>{m}</span>)}</div>
        </div>
      </div>
    </section>
  );
}
