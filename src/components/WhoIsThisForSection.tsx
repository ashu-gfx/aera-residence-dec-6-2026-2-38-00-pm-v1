import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const AUDIENCE_CARDS = [
  {
    num: '01',
    title: 'A second home',
    description:
      'You want somewhere you can reach in an hour, not somewhere you pack a week for.',
    gridPos: 'lg:col-start-1 lg:row-start-1',
  },
  {
    num: '02',
    title: 'Leaving the city',
    description:
      "You're ready to live here full-time without giving up anything the flat gave you.",
    gridPos: 'lg:col-start-2 lg:row-start-1',
  },
  {
    num: '03',
    title: 'Working from home',
    description:
      "You want a study facing the ridge, not a window facing the neighbour's wall.",
    gridPos: 'lg:col-start-1 lg:row-start-2',
  },
  {
    num: '04',
    title: 'Family',
    description:
      'Four bedrooms, two baths and a plot with somewhere for the kids to run.',
    gridPos: 'lg:col-start-3 lg:row-start-2',
  },
  {
    num: '05',
    title: 'An investment',
    description:
      'A liquid asset in a closed location: land freehold, house complete, offers considered.',
    gridPos: 'lg:col-start-2 lg:row-start-3',
  },
  {
    num: '06',
    title: 'Short-term letting',
    description:
      'Ready to rent out tomorrow — furnished, equipped, and reachable year-round.',
    gridPos: 'lg:col-start-3 lg:row-start-3',
  },
];

export default function WhoIsThisForSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const emblemRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      if (emblemRef.current) {
        gsap.fromTo(
          emblemRef.current,
          { scale: 0.72, rotation: -24, y: -36, opacity: 0.25 },
          {
            scale: 1,
            rotation: 0,
            y: 0,
            opacity: 1,
            ease: 'power2.out',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top 75%',
              end: 'center center',
              scrub: 0.6,
            },
          }
        );
      }

      gsap.from('.audience-card', {
        y: 28,
        opacity: 0,
        duration: 0.7,
        stagger: 0.08,
        ease: 'power2.out',
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: '.audience-grid',
          start: 'top 80%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="relative bg-white py-20 md:py-28 px-5 md:px-10 max-w-[1360px] mx-auto overflow-hidden"
    >
      {/* Top 2-Column Editorial Header */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-start mb-12 md:mb-16">
        <div className="lg:col-span-6">
          <div className="text-sm font-medium text-[#141414] flex items-center gap-2">
            <span aria-hidden="true" className="text-[#71717a]">•</span>
            <span>Who this is for</span>
          </div>
        </div>

        <div className="lg:col-span-6">
          <p className="text-sm sm:text-[15px] text-[#52525B] leading-relaxed max-w-md lg:ml-auto">
            This house isn&apos;t for everyone, and that&apos;s the point. It&apos;s for people who&apos;ve already worked out how they want to live — with a view instead of a fence, quiet instead of a shared courtyard.
          </p>
        </div>
      </div>

      {/* Asymmetrical 3x3 Desktop Grid with Kinetic Center Architectural Monogram */}
      <div className="audience-grid relative grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">
        {AUDIENCE_CARDS.map((card) => (
          <article
            key={card.num}
            className={`audience-card ${card.gridPos} bg-[#F5F5F6] hover:bg-[#EFEFF1] transition-colors duration-200 rounded-2xl p-6 md:p-8 min-h-[240px] md:min-h-[285px] flex flex-col justify-between`}
          >
            <div>
              <span className="text-xs font-medium text-[#71717a] tabular-nums">{card.num}</span>
              <h3 className="mt-2 font-display text-2xl sm:text-[26px] font-light text-[#141414] tracking-tight">
                {card.title}
              </h3>
            </div>

            <p className="mt-8 text-sm text-[#52525B] leading-relaxed">
              {card.description}
            </p>
          </article>
        ))}

        {/* Kinetic Center Architectural Crest (Desktop row 2 col 2; subtly integrated on mobile) */}
        <div
          ref={emblemRef}
          aria-hidden="true"
          className="hidden lg:flex lg:col-start-2 lg:row-start-2 items-center justify-center min-h-[285px] pointer-events-none select-none"
        >
          <svg
            width="136"
            height="136"
            viewBox="0 0 140 140"
            fill="none"
            className="text-[#141414]"
          >
            {/* Geometric architectural gable + inverted valley arch emblem */}
            <path
              d="M36 28V78C36 96.7777 51.2223 112 70 112C88.7777 112 104 96.7777 104 78V28"
              stroke="currentColor"
              strokeWidth="18"
              strokeLinecap="round"
            />
            <circle cx="70" cy="40" r="9" fill="currentColor" />
          </svg>
        </div>
      </div>
    </section>
  );
}
