import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowRight } from 'lucide-react';

gsap.registerPlugin(ScrollTrigger);

interface HeroSectionProps {
  heroImageSrc: string;
  onBookViewing: () => void;
}

export default function HeroSection({ heroImageSrc, onBookViewing }: HeroSectionProps) {
  const sectionRef = useRef<HTMLElement | null>(null);
  const bgRef = useRef<HTMLImageElement | null>(null);
  const captionRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-stagger', {
        y: 22,
        opacity: 0,
        duration: 0.85,
        stagger: 0.1,
        ease: 'power3.out',
        clearProps: 'transform,opacity',
      });

      if (bgRef.current) {
        gsap.to(bgRef.current, {
          yPercent: 10,
          scale: 1.05,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      if (captionRef.current) {
        gsap.fromTo(
          captionRef.current,
          { y: 20, opacity: 0.35 },
          {
            y: 0,
            opacity: 1,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: '35% top',
              end: '85% top',
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="top"
      ref={sectionRef}
      className="relative w-full min-h-[100svh] flex flex-col justify-between overflow-hidden bg-[#466f8e]"
    >
      {/* Background Architectural Photograph with Parallax */}
      <div className="absolute inset-0 z-0 overflow-hidden">
        <img
          ref={bgRef}
          src={heroImageSrc}
          alt="AERA two-story charred cedar and glass house on a south-facing alpine slope at dusk"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-center scale-[1.02]"
        />
        {/* Top sky atmospheric scrim for high-contrast white headline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[55%] bg-gradient-to-b from-[#3f6786]/90 via-[#4b7697]/55 to-transparent"
        />
        {/* Bottom slope scrim for lower caption */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#101820]/80 via-[#101820]/35 to-transparent"
        />
      </div>

      {/* Upper Sky Hero Headline & CTA */}
      <div className="relative z-10 pt-28 sm:pt-32 md:pt-36 px-5 text-center max-w-3xl mx-auto flex flex-col items-center">
        <h1
          className="hero-stagger font-display font-light text-white tracking-[-0.03em] leading-[1.06]"
          style={{
            fontSize: 'clamp(2.35rem, 5.2vw, 4.25rem)',
            textWrap: 'balance',
          }}
        >
          Where the road ends
          <br />
          and the quiet begins
        </h1>

        <p className="hero-stagger mt-5 text-white/90 text-sm sm:text-[15px] leading-relaxed max-w-[440px]">
          A 240 m² house on a south-facing slope, 40 minutes from the city. One owner, one view, no neighbours in sight.
        </p>

        <div className="hero-stagger mt-7">
          <button
            type="button"
            onClick={onBookViewing}
            className="group inline-flex items-center gap-4 bg-[#141414] hover:bg-[#222225] text-white rounded-xl pl-5 pr-2 py-2 text-sm font-medium transition-all duration-200 shadow-[0_12px_32px_rgba(0,0,0,0.22)] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <span className="whitespace-nowrap">Book a viewing</span>
            <span className="w-8 h-8 rounded-lg bg-white text-[#141414] flex items-center justify-center transition-transform duration-200 group-hover:translate-x-0.5">
              <ArrowRight className="w-4 h-4" />
            </span>
          </button>
        </div>
      </div>

      {/* Architectural Horizon Caption at bottom of hero image */}
      <div
        ref={captionRef}
        className="relative z-10 pb-8 md:pb-12 pt-52 md:pt-64 px-5 text-center"
      >
        <p className="font-display font-light text-white/95 text-base sm:text-lg leading-snug tracking-tight max-w-md mx-auto">
          Finished and ready to live in —
          <br />
          heat, light and everything in between
        </p>
      </div>
    </section>
  );
}
