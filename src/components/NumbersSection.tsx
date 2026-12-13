import { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

const METRICS = [
  {
    target: 240,
    decimals: 0,
    unit: 'm² of living space',
    startValue: 180,
  },
  {
    target: 3.2,
    decimals: 1,
    unit: 'metre ceilings',
    startValue: 2.4,
  },
  {
    target: 40,
    decimals: 0,
    unit: 'minutes to the city',
    startValue: 28,
  },
];

export default function NumbersSection() {
  const sectionRef = useRef<HTMLElement | null>(null);
  const numberRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced || !sectionRef.current) return;

    const ctx = gsap.context(() => {
      METRICS.forEach((metric, index) => {
        const el = numberRefs.current[index];
        if (!el) return;

        const counter = { val: metric.startValue };
        gsap.to(counter, {
          val: metric.target,
          duration: 1.4,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top 76%',
            once: true,
          },
          onUpdate: () => {
            if (!el) return;
            el.textContent =
              metric.decimals > 0
                ? counter.val.toFixed(metric.decimals)
                : Math.round(counter.val).toString();
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      ref={sectionRef}
      className="bg-white py-20 md:py-32 px-5 md:px-10 max-w-[1200px] mx-auto text-center"
    >
      <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-[#141414]">
        <span aria-hidden="true" className="text-[#71717a]">•</span>
        <span>By the numbers</span>
      </div>

      <h2
        className="mt-5 font-display font-light text-[#141414] tracking-[-0.025em] leading-[1.15] max-w-2xl mx-auto"
        style={{
          fontSize: 'clamp(1.75rem, 3.4vw, 2.75rem)',
          textWrap: 'balance',
        }}
      >
        A light on the mountain, kept on just for you.
      </h2>

      <p className="mt-4 text-sm text-[#71717a] leading-relaxed max-w-md mx-auto">
        Forty minutes to the city centre, sealed road to the gate, nearest neighbour behind the hill
      </p>

      <div className="mt-14 md:mt-20 grid grid-cols-1 md:grid-cols-3 gap-12 md:gap-8">
        {METRICS.map((metric, idx) => (
          <div key={metric.unit} className="flex flex-col items-center">
            <span
              ref={(el) => {
                numberRefs.current[idx] = el;
              }}
              className="font-display font-light text-[#141414] tracking-[-0.04em] tabular-nums leading-none"
              style={{ fontSize: 'clamp(3.25rem, 5.5vw, 4.75rem)' }}
            >
              {metric.decimals > 0 ? metric.target.toFixed(metric.decimals) : metric.target}
            </span>
            <span className="mt-3 text-sm text-[#52525B]">{metric.unit}</span>
          </div>
        ))}
      </div>
    </section>
  );
}
