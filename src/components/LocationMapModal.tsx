import { useEffect, useRef, useState } from 'react';
import { X, Compass, Route, Mountain, Check } from 'lucide-react';
import {
  MapCameraPreset,
  TopographyController,
  mountTopographyScene,
} from '../three/createTopographyScene';

interface LocationMapModalProps {
  open: boolean;
  onClose: () => void;
  onBookViewing: () => void;
}

const SITE_FACTS = [
  '640 m elevation · South-facing ridge',
  '15 min to schools, shops & motorway',
  '40 min to city centre via sealed road',
  'Mains water, 3-phase power & 1 Gbps fibre',
];

export default function LocationMapModal({
  open,
  onClose,
  onBookViewing,
}: LocationMapModalProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const controllerRef = useRef<TopographyController | null>(null);
  const [preset, setPreset] = useState<MapCameraPreset>('overview');
  const [webglError, setWebglError] = useState(false);

  useEffect(() => {
    if (!open) return;

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!open || webglError) return;
    const container = mountRef.current;
    if (!container) return;

    const controller = mountTopographyScene(container, () => setWebglError(true));
    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [open, webglError]);

  if (!open) return null;

  const selectPreset = (next: MapCameraPreset) => {
    setPreset(next);
    controllerRef.current?.setPreset(next);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="map-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/60"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bg-white rounded-3xl w-full max-w-4xl overflow-hidden shadow-[0_24px_80px_rgba(0,0,0,0.35)] border border-black/10">
        {/* Header */}
        <div className="px-6 py-5 border-b border-black/10 flex items-center justify-between gap-4">
          <div>
            <h2 id="map-modal-title" className="font-display text-xl font-medium text-[#141414]">
              Ridge Topography &amp; Access
            </h2>
            <p className="text-xs text-[#71717a] mt-0.5 tabular-nums">
              46.8421° N, 11.9540° E · Last parcel before protected treeline
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-xl bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#141414] flex items-center justify-center transition-colors cursor-pointer"
            aria-label="Close map modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 3D Topographic Viewport */}
        <div className="relative h-[320px] sm:h-[380px] bg-[#1c2b38]">
          <div ref={mountRef} className="absolute inset-0 w-full h-full" />

          {webglError && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-white/85 px-6 text-center">
              <Mountain className="w-8 h-8 mb-2 text-white/70" />
              <p className="text-sm font-medium">South Ridge Parcel · 0.45 Acres Freehold</p>
              <p className="text-xs text-white/65 mt-1">
                Sealed winter-cleared access road ending directly at the property gate.
              </p>
            </div>
          )}

          {/* Camera Preset Bar */}
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-10 flex items-center gap-1.5 bg-[#141414]/90 p-1.5 rounded-2xl border border-white/10">
            <button
              type="button"
              onClick={() => selectPreset('overview')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                preset === 'overview'
                  ? 'bg-white text-[#141414]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Ridge Overview</span>
            </button>
            <button
              type="button"
              onClick={() => selectPreset('slope')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                preset === 'slope'
                  ? 'bg-white text-[#141414]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Mountain className="w-3.5 h-3.5" />
              <span>South Slope</span>
            </button>
            <button
              type="button"
              onClick={() => selectPreset('road')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                preset === 'road'
                  ? 'bg-white text-[#141414]'
                  : 'text-white/80 hover:text-white'
              }`}
            >
              <Route className="w-3.5 h-3.5" />
              <span>Access Road</span>
            </button>
          </div>
        </div>

        {/* Site Infrastructure & Direct Action */}
        <div className="p-6 bg-white flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-2.5">
            {SITE_FACTS.map((fact) => (
              <div key={fact} className="flex items-center gap-2 text-xs sm:text-sm text-[#3F3F46]">
                <Check className="w-4 h-4 text-[#141414] shrink-0" />
                <span>{fact}</span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => {
              onClose();
              onBookViewing();
            }}
            className="px-5 py-3 rounded-xl bg-[#141414] hover:bg-[#27272A] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Request site directions
          </button>
        </div>
      </div>
    </div>
  );
}
