import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';
import House3DViewer from './House3DViewer';

gsap.registerPlugin(ScrollTrigger);

interface AboutSectionProps {
  portraitSrc: string;
  showcaseFallbackSrc: string;
  onBookViewing: () => void;
  onOpenFloorplan: () => void;
}

const ABOUT_TEXT =
  'AERA is two floors of cedar and glass, set into the slope. Floor-to-ceiling windows open the living room to the valley, and the terrace runs into the treeline. Everything is done — down to the last socket.';

export default function AboutSection({
  portraitSrc,
  showcaseFallbackSrc,
  onBookViewing,
  onOpenFloorplan,
}: AboutSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wordsContainerRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !wordsContainerRef.current) return;

    const ctx = gsap.context(() => {
      const words = wordsContainerRef.current?.querySelectorAll('.reveal-word');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { opacity: 0.22 },
          {
            opacity: 1,
            stagger: 0.08,
            ease: 'none',
            scrollTrigger: {
              trigger: wordsContainerRef.current,
              start: 'top 82%',
              end: 'bottom 45%',
              scrub: 0.5,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const words = ABOUT_TEXT.split(' ');

  return (
    <section
      id="the-house"
      ref={sectionRef}
      className="bg-white py-20 md:py-28 px-5 md:px-10 max-w-[1360px] mx-auto"
    >
      {/* Editorial 2-Column Intro with Word-by-Word Scroll Reveal */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
        <div className="lg:col-span-5">
          <div className="text-sm font-medium text-[#141414] flex items-center gap-2">
            <span aria-hidden="true" className="text-[#71717a]">•</span>
            <span>About the house</span>
          </div>
        </div>

        <div className="lg:col-span-7">
          <p
            ref={wordsContainerRef}
            className="font-display font-light text-[26px] sm:text-[32px] md:text-[38px] leading-[1.24] tracking-[-0.02em] text-[#141414]"
          >
            {words.map((word, idx) => (
              <span key={idx} className="reveal-word inline-block mr-[0.28em]">
                {word}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* Hairline Divider */}
      <div className="border-t border-black/10 my-14 md:my-20" />

      {/* Key Ownership Highlights & Action Row */}
      <div
        id="price"
        className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start md:items-center mb-12 md:mb-14"
      >
        <div className="md:col-span-4 flex flex-col gap-3">
          {/* Minimal Circular Architectural Mark */}
          <div className="w-10 h-10 rounded-full border border-black/15 flex items-center justify-center text-[#141414]">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <circle cx="8" cy="8" r="5.5" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </div>
          <h2 className="font-display text-lg font-medium text-[#141414]">Move-in ready</h2>
          <p className="text-sm text-[#52525B] leading-relaxed max-w-xs">
            Full finish, built-in kitchen and appliances included in the price.
          </p>
        </div>

        <div className="md:col-span-4 flex flex-col gap-3">
          {/* Minimal Gable Triangle Architectural Mark */}
          <div className="w-10 h-10 rounded-full border border-black/15 flex items-center justify-center text-[#141414]">
            <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
              <path d="M8 2.5L13.5 12.5H2.5L8 2.5Z" stroke="currentColor" strokeWidth="1.2" />
            </svg>
          </div>
          <h2 className="font-display text-lg font-medium text-[#141414]">Freehold land</h2>
          <p className="text-sm text-[#52525B] leading-relaxed max-w-xs">
            0.45 acres, title clear, no charges or easements.
          </p>
        </div>

        <div className="md:col-span-4 flex flex-col md:items-end gap-3">
          <button
            type="button"
            onClick={onBookViewing}
            className="group w-full sm:w-auto inline-flex items-center justify-between gap-6 bg-[#141414] hover:bg-[#222225] text-white rounded-xl pl-5 pr-2 py-2 text-sm font-medium transition-colors cursor-pointer"
          >
            <span className="whitespace-nowrap">Book a viewing</span>
            <span className="w-8 h-8 rounded-lg bg-white text-[#141414] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenFloorplan}
            className="text-xs font-medium text-[#52525B] hover:text-[#141414] underline underline-offset-4 transition-colors cursor-pointer text-left md:text-right"
          >
            View floorplan &amp; €890,000 guide price
          </button>
        </div>
      </div>

      {/* 2-Column Balanced Bento: Review Portrait Card + Interactive 3D House Twin */}
      <div id="reviews" className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Left Card: Portrait & First-Viewer Quote */}
        <div className="relative rounded-3xl overflow-hidden bg-[#F5F5F6] min-h-[440px] md:min-h-[540px] flex flex-col justify-end">
          <img
            src={portraitSrc}
            alt="Portrait of the first visitor at AERA Residence"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full object-cover object-top"
          />

          <div className="relative z-10 m-4 sm:m-5 bg-white rounded-2xl p-5 sm:p-6 shadow-[0_10px_32px_rgba(0,0,0,0.08)] flex items-end justify-between gap-4">
            <div>
              <p className="font-display text-lg sm:text-xl font-normal text-[#141414] tracking-tight">
                We stayed until it got dark.
              </p>
              <p className="mt-1.5 text-xs sm:text-sm text-[#71717a]">
                The first family to view it, spring 2026
              </p>
            </div>
            <span
              aria-hidden="true"
              className="font-display text-3xl leading-none text-[#141414] select-none shrink-0"
            >
              ❞
            </span>
          </div>
        </div>

        {/* Right Card: Real-Time Three.js 3D Architectural Twin + Scrubber */}
        <House3DViewer fallbackImageSrc={showcaseFallbackSrc} />
      </div>
    </section>
  );
}
