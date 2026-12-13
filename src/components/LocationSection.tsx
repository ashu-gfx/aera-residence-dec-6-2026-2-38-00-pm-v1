import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface LocationSectionProps {
  facadeImageSrc: string;
  onOpenMap: () => void;
}

const LOCATION_COPY =
  'The house sits last in the line — beyond it, only forest and ridge. Mains water and power, fibre broadband, and a road that gets cleared all winter. Isolation without the trade-offs: schools, shops and the motorway are fifteen minutes out.';

export default function LocationSection({ facadeImageSrc, onOpenMap }: LocationSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const wordsRef = useRef<HTMLParagraphElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !wordsRef.current) return;

    const ctx = gsap.context(() => {
      const words = wordsRef.current?.querySelectorAll('.loc-word');
      if (words && words.length > 0) {
        gsap.fromTo(
          words,
          { opacity: 0.35 },
          {
            opacity: 1,
            stagger: 0.07,
            ease: 'none',
            scrollTrigger: {
              trigger: wordsRef.current,
              start: 'top 80%',
              end: 'bottom 45%',
              scrub: 0.5,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const words = LOCATION_COPY.split(' ');

  return (
    <section
      id="location"
      ref={sectionRef}
      className="relative w-full overflow-hidden bg-[#466f8e]"
    >
      {/* Background Architectural Corner Facade Image */}
      <div className="relative w-full min-h-[760px] sm:min-h-[820px] md:min-h-[900px] flex flex-col justify-between">
        <img
          src={facadeImageSrc}
          alt="Upper floor charred cedar corner and warm-lit glass lounge of AERA house against twilight sky"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-bottom"
        />

        {/* Top sky gradient scrim ensuring WCAG AA readability for centered white prose */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#497292] via-[#497292]/75 to-transparent"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-40 bg-gradient-to-t from-black/45 to-transparent"
        />

        {/* Upper Centered Prose */}
        <div className="relative z-10 pt-20 md:pt-28 px-5 md:px-10 max-w-4xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-white/95">
            <span aria-hidden="true" className="text-white/70">•</span>
            <span>Location</span>
          </div>

          <p
            ref={wordsRef}
            className="mt-6 font-display font-light text-white tracking-[-0.02em] leading-[1.24]"
            style={{ fontSize: 'clamp(1.5rem, 3.1vw, 2.5rem)' }}
          >
            {words.map((word, idx) => (
              <span key={idx} className="loc-word inline-block mr-[0.26em]">
                {word}
              </span>
            ))}
          </p>
        </div>

        {/* Lower Floating Map Action CTA */}
        <div className="relative z-10 pb-14 md:pb-20 px-5 flex justify-center">
          <button
            type="button"
            onClick={onOpenMap}
            className="group inline-flex items-center gap-4 bg-[#141414] hover:bg-[#222225] text-white rounded-xl pl-5 pr-2 py-2 text-sm font-medium transition-all duration-200 shadow-[0_16px_40px_rgba(0,0,0,0.3)] cursor-pointer"
          >
            <span className="whitespace-nowrap">See it on the map</span>
            <span className="w-8 h-8 rounded-lg bg-white text-[#141414] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </div>
    </section>
  );
}
