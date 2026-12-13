import { ChangeEvent, DragEvent, useEffect, useRef, useState } from 'react';
import { RotateCcw, Sun, Moon, Camera, Box, Upload, X } from 'lucide-react';
import {
  AeraHouseController,
  LightingPreset,
  mountAeraHouseScene,
} from '../three/createAeraHouseScene';

interface House3DViewerProps {
  fallbackImageSrc: string;
}

export default function House3DViewer({ fallbackImageSrc }: House3DViewerProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const controllerRef = useRef<AeraHouseController | null>(null);
  const isScrubbingRef = useRef(false);

  const [angleDeg, setAngleDeg] = useState(332);
  const [lighting, setLighting] = useState<LightingPreset>('dusk');
  const [viewMode, setViewMode] = useState<'3d' | 'photo'>('3d');
  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [customModelName, setCustomModelName] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  useEffect(() => {
    const container = mountRef.current;
    if (!container || viewMode !== '3d' || webglUnavailable) return;

    const controller = mountAeraHouseScene(container, {
      onAzimuthChange: (deg) => {
        if (!isScrubbingRef.current) {
          setAngleDeg(deg);
        }
      },
      onWebGLError: () => setWebglUnavailable(true),
    });

    controllerRef.current = controller;

    return () => {
      controller.dispose();
      controllerRef.current = null;
    };
  }, [viewMode, webglUnavailable]);

  const handleScrub = (val: number) => {
    setAngleDeg(val);
    if (viewMode !== '3d') setViewMode('3d');
    controllerRef.current?.setAzimuthDeg(val);
  };

  const toggleLighting = (preset: LightingPreset) => {
    setLighting(preset);
    if (viewMode !== '3d') setViewMode('3d');
    controllerRef.current?.setLighting(preset);
  };

  const handleReset = () => {
    setAngleDeg(332);
    setViewMode('3d');
    controllerRef.current?.resetView();
  };

  const processModelFile = async (file: File | undefined) => {
    if (!file || !controllerRef.current) return;
    setLoadError(null);
    setViewMode('3d');
    try {
      await controllerRef.current.loadModelFile(file);
      setCustomModelName(file.name);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : 'Unable to parse 3D model file.'
      );
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    void processModelFile(e.target.files?.[0]);
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    void processModelFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
      className="relative w-full h-full min-h-[440px] md:min-h-[540px] rounded-3xl overflow-hidden bg-[#466f8e] select-none group"
    >
      <input
        ref={fileInputRef}
        type="file"
        accept=".glb,.gltf,.obj"
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Dedicated Three.js Canvas Mount (No sibling overlays inside mountRef) */}
      <div
        ref={mountRef}
        className={`absolute inset-0 w-full h-full transition-opacity duration-300 ${
          viewMode === '3d' && !webglUnavailable ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        aria-label="Interactive 3D architectural model of the AERA cedar and glass residence"
      />

      {/* Photo fallback / toggle view */}
      {(viewMode === 'photo' || webglUnavailable) && (
        <img
          src={fallbackImageSrc}
          alt="AERA house three-quarter architectural view at dusk"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover"
        />
      )}

      {/* Drag-and-drop indicator */}
      {isDragging && (
        <div className="absolute inset-0 z-20 bg-[#141414]/75 border-2 border-dashed border-white/60 rounded-3xl flex flex-col items-center justify-center text-white pointer-events-none">
          <Upload className="w-8 h-8 mb-2" />
          <p className="text-sm font-medium">Drop .glb, .gltf, or .obj file</p>
        </div>
      )}

      {/* Top-left Load Custom .glb Control */}
      {!webglUnavailable && (
        <div className="absolute top-4 left-4 z-10 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141414]/85 text-white hover:bg-[#141414] border border-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            title="Load a local .glb, .gltf, or .obj 3D model"
          >
            <Upload className="w-3.5 h-3.5" />
            <span>{customModelName ? 'Replace .glb' : 'Load .glb'}</span>
          </button>

          {customModelName && (
            <button
              type="button"
              onClick={() => {
                controllerRef.current?.clearCustomModel();
                setCustomModelName(null);
                setLoadError(null);
              }}
              className="p-1.5 rounded-xl bg-[#141414]/85 text-white hover:bg-[#141414] border border-white/10 transition-colors cursor-pointer"
              aria-label="Restore default architectural villa"
              title="Restore default architectural villa"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Error banner if file failed to parse */}
      {loadError && (
        <div className="absolute top-14 left-4 right-4 z-10 bg-red-950/90 text-white text-xs px-3 py-2 rounded-xl border border-red-400/30">
          {loadError}
        </div>
      )}

      {/* Subtle top-right control strip (solid surface, zero backdrop-blur over WebGL) */}
      <div className="absolute top-4 right-4 z-10 flex items-center gap-1.5">
        <div className="flex items-center bg-[#141414]/85 text-white rounded-xl p-1 border border-white/10">
          <button
            type="button"
            onClick={() => toggleLighting('dusk')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lighting === 'dusk' && viewMode === '3d'
                ? 'bg-white text-[#141414]'
                : 'text-white/80 hover:text-white'
            }`}
            aria-label="Dusk lighting"
          >
            <Moon className="w-3.5 h-3.5" />
            <span>Dusk</span>
          </button>
          <button
            type="button"
            onClick={() => toggleLighting('golden')}
            className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              lighting === 'golden' && viewMode === '3d'
                ? 'bg-white text-[#141414]'
                : 'text-white/80 hover:text-white'
            }`}
            aria-label="Golden hour lighting"
          >
            <Sun className="w-3.5 h-3.5" />
            <span>Golden</span>
          </button>
        </div>

        {!webglUnavailable && (
          <button
            type="button"
            onClick={() => setViewMode((m) => (m === '3d' ? 'photo' : '3d'))}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#141414]/85 text-white hover:bg-[#141414] border border-white/10 text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            aria-label={viewMode === '3d' ? 'Switch to photography view' : 'Switch to 3D model'}
          >
            {viewMode === '3d' ? <Camera className="w-3.5 h-3.5" /> : <Box className="w-3.5 h-3.5" />}
            <span>{viewMode === '3d' ? 'Photo' : '3D Twin'}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleReset}
          className="p-2 rounded-xl bg-[#141414]/85 text-white hover:bg-[#141414] border border-white/10 transition-colors cursor-pointer"
          aria-label="Reset 3D camera angle"
          title="Reset camera angle"
        >
          <RotateCcw className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Bottom White Scrubber Bar matching video 00:02 - 00:04 */}
      <div className="absolute bottom-4 left-4 right-4 z-10 bg-white rounded-2xl px-4 py-3 shadow-[0_8px_24px_rgba(0,0,0,0.12)] flex items-center gap-3">
        <span className="text-[11px] font-medium text-[#71717a] tabular-nums whitespace-nowrap shrink-0">
          360° Orbit
        </span>
        <input
          type="range"
          min={0}
          max={360}
          value={angleDeg}
          onPointerDown={() => {
            isScrubbingRef.current = true;
          }}
          onPointerUp={() => {
            isScrubbingRef.current = false;
          }}
          onChange={(e) => handleScrub(Number(e.target.value))}
          className="aera-scrubber w-full"
          aria-label="Rotate 3D AERA house view"
        />
        <span className="text-[11px] font-medium text-[#141414] tabular-nums w-9 text-right shrink-0">
          {angleDeg}°
        </span>
      </div>
    </div>
  );
}
