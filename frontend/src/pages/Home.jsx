import { useCallback, useRef, useState } from "react";
import Loader from "../components/Loader.jsx";
import Hero from "../sections/Hero.jsx";
import Intro from "../sections/Intro.jsx";
import Capabilities from "../sections/Capabilities.jsx";
import Stats from "../sections/Stats.jsx";
import Build from "../sections/Build.jsx";
import Process from "../sections/Process.jsx";
import Quote from "../sections/Quote.jsx";
import Store from "../sections/Store.jsx";
import Tracking from "../sections/Tracking.jsx";
import Discounts from "../sections/Discounts.jsx";
import Why from "../sections/Why.jsx";
import Reviews from "../sections/Reviews.jsx";
import Faq from "../sections/Faq.jsx";
import CtaBand from "../sections/CtaBand.jsx";
import { usePageEffects } from "../lib/usePageEffects.js";

export default function Home({ introSeen, onIntroSeen }) {
  const main = useRef(null);
  const [showLoader] = useState(!introSeen);
  const [revealed, setRevealed] = useState(introSeen);
  const [heroReady, setHeroReady] = useState(false);

  const handleReady = useCallback(() => setHeroReady(true), []);
  const handleLoaded = () => { setRevealed(true); onIntroSeen(); };

  usePageEffects(main, revealed);

  return (
    <>
      {showLoader && <Loader heroReady={heroReady} onDone={handleLoaded} />}
      <main id="top" ref={main}>
        <Hero revealed={revealed} onReady={handleReady} />
        <Intro />
        <Capabilities />
        <Stats />
        <Build />
        <Process />
        <Quote />
        <Store />
        <Tracking />
        <Discounts />
        <Why />
        <Reviews />
        <Faq />
        <CtaBand />
      </main>
    </>
  );
}
