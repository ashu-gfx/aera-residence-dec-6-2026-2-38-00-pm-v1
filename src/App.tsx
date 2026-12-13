/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { useEffect, useRef, useState } from 'react';
import Lenis from 'lenis';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

import Navbar from './components/Navbar';
import HeroSection from './components/HeroSection';
import AboutSection from './components/AboutSection';
import NumbersSection from './components/NumbersSection';
import LocationSection from './components/LocationSection';
import WhoIsThisForSection from './components/WhoIsThisForSection';
import ContactSection from './components/ContactSection';
import LocationMapModal from './components/LocationMapModal';
import FloorplanDossierModal from './components/FloorplanDossierModal';

gsap.registerPlugin(ScrollTrigger);

const HERO_IMAGE = '/src/assets/images/hero_aera_house_1796541419753.jpg';
const LOCATION_FACADE_IMAGE = '/src/assets/images/location_aera_facade_1796541420110.jpg';
const CONTACT_IMAGE = '/src/assets/images/contact_aera_upward_1796541420436.jpg';
const PORTRAIT_IMAGE = '/src/assets/images/reviewer_portrait_1796541420672.jpg';
const SHOWCASE_FALLBACK_IMAGE = '/src/assets/images/showcase_aera_angle_1796541421416.jpg';

export default function App() {
  const lenisRef = useRef<Lenis | null>(null);
  const contactNameInputRef = useRef<HTMLInputElement | null>(null);
  const [mapOpen, setMapOpen] = useState(false);
  const [floorplanOpen, setFloorplanOpen] = useState(false);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', ScrollTrigger.update);

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const scrollToSection = (sectionId: string, focusContact = false) => {
    const target =
      sectionId === 'top' ? 0 : document.getElementById(sectionId);

    if (target === null) return;

    if (lenisRef.current) {
      lenisRef.current.scrollTo(target, {
        offset: sectionId === 'top' ? 0 : -16,
        duration: 1.1,
      });
    } else if (typeof target === 'number') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } else {
      target.scrollIntoView({ behavior: 'smooth' });
    }

    if (focusContact) {
      window.setTimeout(() => {
        contactNameInputRef.current?.focus({ preventScroll: true });
      }, 750);
    }
  };

  return (
    <div className="min-h-screen bg-white text-[#141414]">
      <Navbar onNavigate={(id) => scrollToSection(id)} />

      <main>
        <HeroSection
          heroImageSrc={HERO_IMAGE}
          onBookViewing={() => scrollToSection('contact', true)}
        />

        <AboutSection
          portraitSrc={PORTRAIT_IMAGE}
          showcaseFallbackSrc={SHOWCASE_FALLBACK_IMAGE}
          onBookViewing={() => scrollToSection('contact', true)}
          onOpenFloorplan={() => setFloorplanOpen(true)}
        />

        <NumbersSection />

        <LocationSection
          facadeImageSrc={LOCATION_FACADE_IMAGE}
          onOpenMap={() => setMapOpen(true)}
        />

        <WhoIsThisForSection />

        <ContactSection
          contactImageSrc={CONTACT_IMAGE}
          inputRef={contactNameInputRef}
        />
      </main>

      <LocationMapModal
        open={mapOpen}
        onClose={() => setMapOpen(false)}
        onBookViewing={() => scrollToSection('contact', true)}
      />

      <FloorplanDossierModal
        open={floorplanOpen}
        onClose={() => setFloorplanOpen(false)}
        onBookViewing={() => scrollToSection('contact', true)}
      />
    </div>
  );
}
