import { Link } from "react-router";
import CapVideo from "../components/CapVideo.jsx";

export default function Capabilities() {
  return (
    <section className="section caps" id="capabilities">
      <div className="container">
        <header className="sec-head sec-head--row reveal">
          <div><span className="label">(02) — Capabilities</span><h2>Three disciplines.<br/><span className="t-grad">One workshop.</span></h2></div>
          <p className="sec-head__aside">Metal, machining and additive work under one roof — so a part can be designed, made, joined and finished without leaving the shop.</p>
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
            <h3>Welding &amp; Fabrication</h3>
            <p>Gates, frames, stands, brackets and structures — built new, repaired or modified. Our fabrication side also builds custom machinery for workshops and small industry.</p>
            <ul className="cap__list"><li>Fabrication from drawings</li><li>Repairs &amp; modifications</li><li>Machinery making</li><li>Wood work &amp; assembly</li></ul>
            <dl className="spec">
              <div><dt>Processes</dt><dd className="tbd">On request</dd></div>
              <div><dt>Materials</dt><dd className="tbd">On request</dd></div>
              <div><dt>On-site work</dt><dd className="tbd">On request</dd></div>
            </dl>
            <Link to="/?service=Welding#quote" className="link-arrow">Quote a welding job</Link>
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
            <h3>CNC Machining</h3>
            <p>Parts cut from your drawing or CAD file — one-off replacements, prototypes and repeat batches, made to the same dimensions every time.</p>
            <ul className="cap__list"><li>From drawings, DXF or STEP</li><li>Prototypes &amp; one-offs</li><li>Repeat batches</li><li>Replacement parts</li></ul>
            <dl className="spec">
              <div><dt>Work area</dt><dd className="tbd">On request</dd></div>
              <div><dt>Materials</dt><dd className="tbd">On request</dd></div>
              <div><dt>Files</dt><dd>STEP · IGES · DXF · DWG</dd></div>
            </dl>
            <Link to="/?service=CNC#quote" className="link-arrow">Quote a CNC part</Link>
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
            <h3>3D Printing</h3>
            <p>FDM printing around the clock — functional parts, jigs, enclosures and prototypes, finished with sanding, polishing, painting or metal plating.</p>
            <ul className="cap__list"><li>Functional parts &amp; jigs</li><li>Prototypes &amp; enclosures</li><li>Free sanding &amp; shining</li><li>Metal plating finish</li></ul>
            <dl className="spec">
              <div><dt>Build volume</dt><dd>300 × 300 × 400 mm</dd></div>
              <div><dt>Materials</dt><dd>PLA · PLA+ · ABS+ · PETG · TPU</dd></div>
              <div><dt>Nozzles</dt><dd>0.2 · 0.4 · 0.8 mm — running 24/7</dd></div>
            </dl>
            <Link to="/?service=3D%20Printing#quote" className="link-arrow">Upload a model</Link>
          </div>
        </article>

        <div className="more" id="services">
          <article className="more__i reveal"><svg viewBox="0 0 24 24"><path d="M12 2 3 7v10l9 5 9-5V7z"/><path d="m3 7 9 5 9-5M12 12v10"/></svg><h4>CAD &amp; 3D design</h4><p>From a sketch, photo or voice note with sizes to a production-ready model.</p></article>
          <article className="more__i reveal"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M8 12a4 4 0 0 1 4-4"/></svg><h4>Plating &amp; finishing</h4><p>Metal plating, smoothing, polishing and painting.</p></article>
          <article className="more__i reveal"><svg viewBox="0 0 24 24"><rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9 2v4M15 2v4M9 18v4M15 18v4M2 9h4M2 15h4M18 9h4M18 15h4"/></svg><h4>Electronics</h4><p>LEDs, sensors and controllers built into machines and products.</p></article>
          <article className="more__i reveal"><svg viewBox="0 0 24 24"><path d="M3 21V10l5 3V10l5 3V6l8 4v11z"/><path d="M7 17h2M12 17h2M17 17h2"/></svg><h4>Machinery making</h4><p>Custom machines and mechanisms, designed and built in-house.</p></article>
        </div>
      </div>
    </section>
  );
}
