import { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface FloorplanDossierModalProps {
  open: boolean;
  onClose: () => void;
  onBookViewing: () => void;
}

const LEVELS = {
  ground: {
    label: 'Ground Floor · 128 m²',
    rooms: [
      { name: 'Living & Valley Lounge', area: '54 m²', note: '3.2 m floor-to-ceiling glazing' },
      { name: 'Built-in Kitchen & Dining', area: '34 m²', note: 'Miele & Gaggenau appliances included' },
      { name: 'Guest Bedroom 04', area: '18 m²', note: 'En-suite garden access' },
      { name: 'Utility, Mudroom & Bath', area: '22 m²', note: 'Underfloor geothermal manifold' },
    ],
  },
  upper: {
    label: 'Upper Floor · 112 m²',
    rooms: [
      { name: 'Primary Suite & Cantilever Balcony', area: '42 m²', note: 'Private south-facing glass terrace' },
      { name: 'Ridge Study / Office', area: '24 m²', note: '1 Gbps fibre & valley corner window' },
      { name: 'Bedrooms 02 & 03', area: '32 m²', note: 'Dual cedar-lined rooms' },
      { name: 'Main Bathroom & Gallery', area: '14 m²', note: 'Freestanding stone soaking tub' },
    ],
  },
};

export default function FloorplanDossierModal({
  open,
  onClose,
  onBookViewing,
}: FloorplanDossierModalProps) {
  const [level, setLevel] = useState<'ground' | 'upper'>('ground');

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const active = LEVELS[level];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="floorplan-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.35)] border border-black/10">
        <div className="px-6 py-5 border-b border-black/10 flex items-center justify-between gap-4">
          <div>
            <h2 id="floorplan-title" className="font-display text-xl font-medium text-[#141414]">
              Floorplan &amp; Freehold Dossier
            </h2>
            <p className="text-xs text-[#71717a] mt-0.5 tabular-nums">
              €890,000 guide price · 240 m² internal · 0.45 acres freehold
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#141414] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close floorplan modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Level Tabs */}
          <div className="inline-flex items-center gap-1 p-1 bg-[#F4F4F5] rounded-xl">
            <button
              type="button"
              onClick={() => setLevel('ground')}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                level === 'ground'
                  ? 'bg-white text-[#141414] shadow-sm'
                  : 'text-[#52525B] hover:text-[#141414]'
              }`}
            >
              Ground Floor (128 m²)
            </button>
            <button
              type="button"
              onClick={() => setLevel('upper')}
              className={`px-4 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                level === 'upper'
                  ? 'bg-white text-[#141414] shadow-sm'
                  : 'text-[#52525B] hover:text-[#141414]'
              }`}
            >
              Upper Floor (112 m²)
            </button>
          </div>

          {/* Architectural Schematic & Room Schedule */}
          <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-stretch">
            {/* Clean Inline Architectural Blueprint SVG */}
            <div className="md:col-span-5 bg-[#F5F5F6] rounded-2xl p-5 flex flex-col justify-between">
              <span className="text-xs font-medium text-[#52525B] tabular-nums">{active.label}</span>
              <svg
                viewBox="0 0 220 150"
                className="w-full h-auto my-4 text-[#141414]"
                fill="none"
                aria-hidden="true"
              >
                <rect x="14" y="18" width="192" height="114" stroke="currentColor" strokeWidth="1.5" />
                {level === 'ground' ? (
                  <>
                    <rect x="14" y="18" width="112" height="114" fill="#E4E4E7" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.2" />
                    <line x1="126" y1="74" x2="206" y2="74" stroke="currentColor" strokeWidth="1.2" />
                    <line x1="14" y1="132" x2="126" y2="132" stroke="#3E6888" strokeWidth="3.5" />
                    <text x="44" y="78" fill="currentColor" fontSize="9" fontFamily="sans-serif">LIVING 54 m²</text>
                    <text x="140" y="50" fill="currentColor" fontSize="8" fontFamily="sans-serif">KITCHEN</text>
                    <text x="140" y="106" fill="currentColor" fontSize="8" fontFamily="sans-serif">BED 04</text>
                  </>
                ) : (
                  <>
                    <rect x="14" y="18" width="84" height="114" fill="#E4E4E7" fillOpacity="0.6" stroke="currentColor" strokeWidth="1.2" />
                    <rect x="130" y="18" width="76" height="114" fill="#E4E4E7" fillOpacity="0.4" stroke="currentColor" strokeWidth="1.2" />
                    <line x1="130" y1="76" x2="206" y2="76" stroke="currentColor" strokeWidth="1.2" />
                    <line x1="14" y1="132" x2="98" y2="132" stroke="#3E6888" strokeWidth="3.5" />
                    <line x1="130" y1="132" x2="206" y2="132" stroke="#3E6888" strokeWidth="3.5" />
                    <text x="28" y="78" fill="currentColor" fontSize="8.5" fontFamily="sans-serif">PRIMARY 42 m²</text>
                    <text x="144" y="50" fill="currentColor" fontSize="8" fontFamily="sans-serif">STUDY 24 m²</text>
                    <text x="144" y="108" fill="currentColor" fontSize="8" fontFamily="sans-serif">BED 02/03</text>
                  </>
                )}
              </svg>
              <span className="text-[11px] text-[#71717a]">
                Blue edge indicates south-facing floor-to-ceiling valley glazing
              </span>
            </div>

            {/* Room Breakdown List */}
            <div className="md:col-span-7 divide-y divide-black/10">
              {active.rooms.map((room) => (
                <div key={room.name} className="py-3.5 first:pt-0 last:pb-0 flex items-baseline justify-between gap-4">
                  <div>
                    <p className="text-sm font-medium text-[#141414]">{room.name}</p>
                    <p className="text-xs text-[#71717a] mt-0.5">{room.note}</p>
                  </div>
                  <span className="text-sm font-medium text-[#141414] tabular-nums shrink-0">
                    {room.area}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-2 border-t border-black/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <p className="text-xs text-[#52525B]">
              Includes all built-in joinery, heat-pump underfloor heating, and 0.45-acre freehold title.
            </p>
            <button
              type="button"
              onClick={() => {
                onClose();
                onBookViewing();
              }}
              className="px-5 py-2.5 rounded-xl bg-[#141414] hover:bg-[#27272A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Book a private viewing
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
