import { useState } from 'react';
import { Menu, X } from 'lucide-react';

interface NavbarProps {
  onNavigate: (sectionId: string) => void;
}

const NAV_ITEMS = [
  { id: 'the-house', label: 'The house' },
  { id: 'location', label: 'Location' },
  { id: 'price', label: 'Price' },
  { id: 'reviews', label: 'Reviews' },
];

function AeraHomeIcon() {
  return (
    <svg
      width="18"
      height="18"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d="M3 10.5L12 3l9 7.5" />
      <path d="M5.5 8.5V20a1 1 0 0 0 1 1h11a1 1 0 0 0 1-1V8.5" />
      <path d="M10 21v-5.5a2 2 0 0 1 4 0V21" />
    </svg>
  );
}

export default function Navbar({ onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLinkClick = (id: string) => {
    setMobileOpen(false);
    onNavigate(id);
  };

  return (
    <>
      {/* Desktop Floating Top Bar (3-zone contract) */}
      <header className="hidden md:flex fixed top-4 left-1/2 -translate-x-1/2 z-40 items-center justify-between gap-8 bg-white/95 backdrop-blur-md rounded-2xl px-2 py-1.5 shadow-[0_8px_30px_rgba(15,23,42,0.1)] border border-black/[0.06]">
        {/* Zone 1: Home / Brand Icon */}
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="w-9 h-9 rounded-xl bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#141414] flex items-center justify-center transition-colors shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
          aria-label="AERA Residence Home"
        >
          <AeraHomeIcon />
        </button>

        {/* Zone 2: 4 single-line nav links */}
        <nav aria-label="Primary navigation" className="flex items-center gap-6">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => handleLinkClick(item.id)}
              className="text-[13px] font-medium text-[#52525B] hover:text-[#141414] transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#141414]"
            >
              {item.label}
            </button>
          ))}
        </nav>

        {/* Zone 3: Primary Contact CTA */}
        <button
          type="button"
          onClick={() => handleLinkClick('contact')}
          className="px-4 py-2 rounded-xl bg-[#141414] hover:bg-[#27272A] text-white text-[13px] font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#141414]"
        >
          Contact
        </button>
      </header>

      {/* Mobile Top Bar (<= 15% viewport height cap) */}
      <header className="md:hidden fixed top-3 left-3 right-3 z-40 flex items-center justify-between bg-white/95 backdrop-blur-md rounded-2xl px-2.5 py-2 shadow-[0_8px_24px_rgba(15,23,42,0.1)] border border-black/[0.06]">
        <button
          type="button"
          onClick={() => handleLinkClick('top')}
          className="w-10 h-10 rounded-xl bg-[#F4F4F5] text-[#141414] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label="AERA Residence Home"
        >
          <AeraHomeIcon />
        </button>

        <span className="font-display text-sm font-medium tracking-tight text-[#141414] whitespace-nowrap">
          AERA
        </span>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="w-10 h-10 rounded-xl bg-[#F4F4F5] text-[#141414] flex items-center justify-center shrink-0 cursor-pointer"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </header>

      {/* Mobile Fullscreen Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden fixed inset-0 z-30 bg-white pt-24 px-6 pb-8 flex flex-col justify-between">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-2">
            {NAV_ITEMS.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleLinkClick(item.id)}
                className="text-left py-4 border-b border-black/10 font-display text-2xl font-light text-[#141414] cursor-pointer"
              >
                {item.label}
              </button>
            ))}
          </nav>

          <button
            type="button"
            onClick={() => handleLinkClick('contact')}
            className="w-full py-4 rounded-xl bg-[#141414] text-white font-medium text-base cursor-pointer"
          >
            Book a viewing
          </button>
        </div>
      )}
    </>
  );
}
