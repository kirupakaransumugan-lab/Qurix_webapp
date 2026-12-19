import { Link } from "react-router";
import CapVideo from "../components/CapVideo.jsx";
import { whatsappLink } from "../lib/contact.js";
import { useLang } from "../lib/lang.jsx";

const List = ({ items }) => <ul className="cap__list">{items.map((i) => <li key={i}>{i}</li>)}</ul>;
const MORE_ICONS = [
  <><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/></>,
  <><circle cx="12" cy="12" r="8"/><path d="M8 12a4 4 0 0 1 4-4"/></>,
  <><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></>,
  <><path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/><path d="M7 17h2M12 17h2M17 17h2"/></>,
];

export default function Capabilities() {
  const { t } = useLang();
  const req = <dd className="tbd">{t("caps.onRequest")}</dd>;
  return (
    <section className="section caps" id="capabilities">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">{t("caps.label")}</span><h2>{t("caps.h2a")}<br/><span className="t-grad">{t("caps.h2b")}</span></h2></div>
          <p className="sec-head__aside">{t("caps.aside")}</p>
        </header>

        <article className="cap reveal">
          <div className="cap__media cap__media--weld">
            <CapVideo src="/media/welding.mp4" />
            <svg className="cap__art" viewBox="0 0 400 260" aria-hidden="true">
              <path className="draw" d="M40 200h320M60 200v-70h120v70M180 130l90-50 70 30v90"/>
              <path className="draw" d="M240 60l-40 60M236 56l12 8"/>
              <g className="sparks"><path d="M200 120l-22 -14M200 120l-6 -26M200 120l18 -18M200 120l26 -2M200 120l-26 6"/></g>
              <circle className="arc" cx="200" cy="120" r="6"/>
            </svg>
            <span className="cap__idx">01</span>
          </div>
          <div className="cap__body">
            <h3>{t("caps.weld.h3")}</h3>
            <p>{t("caps.weld.p")}</p>
            <List items={t("caps.weld.list")} />
            <dl className="spec">
              <div><dt>{t("caps.weld.processes")}</dt>{req}</div>
              <div><dt>{t("caps.materials")}</dt>{req}</div>
              <div><dt>{t("caps.onSite")}</dt>{req}</div>
            </dl>
            <Link to="/?service=Welding#quote" className="link-arrow">{t("caps.weld.link")}</Link>
          </div>
        </article>

        <article className="cap cap--flip reveal">
          <div className="cap__media cap__media--cnc">
            <CapVideo src="/media/cnc.mp4" />
            <svg className="cap__art" viewBox="0 0 400 260" aria-hidden="true">
              <path className="draw" d="M40 210h320M70 210v-30h260v30"/>
              <path className="draw" d="M190 30h20v70h-20zM196 100h8v40h-8z"/>
              <path className="toolpath" d="M90 180h40v-20h40v20h60v-30h40v30h40"/>
              <path className="draw" d="M150 30h100"/>
            </svg>
            <span className="cap__idx">02</span>
          </div>
          <div className="cap__body">
            <h3>{t("caps.cnc.h3")}</h3>
            <p>{t("caps.cnc.p")}</p>
            <List items={t("caps.cnc.list")} />
            <dl className="spec">
              <div><dt>{t("caps.cnc.area")}</dt>{req}</div>
              <div><dt>{t("caps.materials")}</dt>{req}</div>
              <div><dt>{t("caps.cnc.files")}</dt><dd>STEP · IGES · DXF · DWG</dd></div>
            </dl>
            <Link to="/?service=CNC#quote" className="link-arrow">{t("caps.cnc.link")}</Link>
          </div>
        </article>

        <article className="cap reveal">
          <div className="cap__media cap__media--print">
            <CapVideo src="/media/printing.mp4" />
            <svg className="cap__art" viewBox="0 0 400 260" aria-hidden="true">
              <path className="draw" d="M60 220h280M80 220V40h240v180M80 60h240"/>
              <path className="draw" d="M180 60v30h40V60M192 90l8 14 8-14"/>
              <g className="layers"><path d="M150 210h100"/><path d="M152 202h96"/><path d="M155 194h90"/><path d="M159 186h82"/><path d="M164 178h72"/><path d="M170 170h60"/><path d="M178 162h44"/></g>
            </svg>
            <span className="cap__idx">03</span>
          </div>
          <div className="cap__body">
            <h3>{t("caps.print.h3")}</h3>
            <p>{t("caps.print.p")}</p>
            <List items={t("caps.print.list")} />
            <dl className="spec">
              <div><dt>{t("caps.print.volume")}</dt><dd>300 × 300 × 400 mm</dd></div>
              <div><dt>{t("caps.materials")}</dt><dd>PLA · PLA+ · ABS+ · PETG · TPU</dd></div>
              <div><dt>{t("caps.print.nozzles")}</dt><dd>{t("caps.print.running")}</dd></div>
            </dl>
            <Link to="/?service=3D%20Printing#quote" className="link-arrow">{t("caps.print.link")}</Link>
          </div>
        </article>

        <article className="cap cap--flip reveal">
          <div className="cap__media cap__media--web">
            <CapVideo src="/media/web-it.mp4" />
            <svg className="cap__art" viewBox="0 0 400 260" aria-hidden="true">
              <path className="draw" d="M110 22h180v106H110zM110 44h180"/>
              <path className="draw" d="M124 33h.01M136 33h.01M148 33h.01M166 29h110v8H166z"/>
              <path className="draw" d="M150 68l-14 16 14 16M250 68l14 16-14 16M212 62l-24 48"/>
              <g className="layers"><path d="M160 66h22"/><path d="M160 78h14"/><path d="M218 92h22"/><path d="M218 104h14"/></g>
              <path className="toolpath" d="M200 128v22M90 150h220M90 150v24M200 150v24M310 150v24"/>
              <circle className="arc" cx="200" cy="150" r="5"/>
              <path className="draw" d="M50 174h80v46H50zM160 174h80v46h-80zM270 174h80v46h-80zM62 190h40M172 190h40M282 190h40"/>
            </svg>
            <span className="cap__idx">04</span>
          </div>
          <div className="cap__body">
            <h3>{t("caps.web.h3")}</h3>
            <p>{t("caps.web.p")}</p>
            <List items={t("caps.web.list")} />
            <dl className="spec">
              <div><dt>{t("caps.web.projects")}</dt>{req}</div>
              <div><dt>{t("caps.web.onSite")}</dt>{req}</div>
              <div><dt>{t("caps.web.languages")}</dt><dd>English · தமிழ் · සිංහල</dd></div>
            </dl>
            <a href={whatsappLink("Hello Qurix, I'd like to talk about a website or IT work.")} target="_blank" rel="noopener" className="link-arrow">{t("caps.web.link")}</a>
          </div>
        </article>

        <div className="more" id="services">
          {t("caps.more").map(([title, text], i) => <article key={i} className="more__i reveal"><svg viewBox="0 0 24 24">{MORE_ICONS[i]}</svg><h4>{title}</h4><p>{text}</p></article>)}
        </div>
      </div>
    </section>
  );
}
