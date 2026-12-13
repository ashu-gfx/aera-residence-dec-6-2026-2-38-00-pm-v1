import * as THREE from 'three';

let cachedSoftwareGl: boolean | null = null;

export function detectSoftwareWebGL(): boolean {
  if (cachedSoftwareGl !== null) return cachedSoftwareGl;
  if (typeof document === 'undefined') return false;
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2') || canvas.getContext('webgl');
    if (!gl) {
      cachedSoftwareGl = true;
      return true;
    }
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    cachedSoftwareGl = /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    return cachedSoftwareGl;
  } catch {
    cachedSoftwareGl = true;
    return true;
  }
}

export function createCharredCedarTextures(maxAnisotropy: number) {
  const width = 512;
  const height = 512;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = width;
  colorCanvas.height = height;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = width;
  bumpCanvas.height = height;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#202224';
  ctx.fillRect(0, 0, width, height);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, width, height);

  const plankCount = 24;
  const plankW = width / plankCount;

  for (let i = 0; i < plankCount; i++) {
    const x = i * plankW;
    const shade = 26 + ((i * 19) % 14);
    ctx.fillStyle = `rgb(${shade}, ${shade + 1}, ${shade + 3})`;
    ctx.fillRect(x + 1, 0, plankW - 2, height);

    ctx.fillStyle = '#0d0e10';
    ctx.fillRect(x, 0, 1.6, height);

    bCtx.fillStyle = '#222222';
    bCtx.fillRect(x, 0, 2, height);
    bCtx.fillStyle = '#bcbcbc';
    bCtx.fillRect(x + 2, 0, plankW - 2, height);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(3, 1.5);
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 1.5);
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createHorizontalTeakMaps(maxAnisotropy: number, repeatX: number, repeatY: number) {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  const slats = 28;
  const slatH = size / slats;

  for (let i = 0; i < slats; i++) {
    const y = i * slatH;
    const baseBump = 165 + ((i * 17) % 35);
    bCtx.fillStyle = `rgb(${baseBump},${baseBump},${baseBump})`;
    bCtx.fillRect(0, y + 2, size, slatH - 2);
    // Plank shadow groove
    bCtx.fillStyle = '#1d1d1d';
    bCtx.fillRect(0, y, size, 2.2);

    const baseRough = 155 + ((i * 23) % 45);
    rCtx.fillStyle = `rgb(${baseRough},${baseRough},${baseRough})`;
    rCtx.fillRect(0, y + 2, size, slatH - 2);
    rCtx.fillStyle = '#e5e5e5';
    rCtx.fillRect(0, y, size, 2.2);

    // Horizontal wood grain striations
    for (let g = 0; g < 10; g++) {
      const gy = y + 3 + ((g * 3.1) % Math.max(2, slatH - 4));
      bCtx.fillStyle = g % 2 === 0 ? 'rgba(90,90,90,0.28)' : 'rgba(235,235,235,0.22)';
      bCtx.fillRect(0, gy, size, 1);
      rCtx.fillStyle = g % 2 === 0 ? 'rgba(120,120,120,0.25)' : 'rgba(210,210,210,0.2)';
      rCtx.fillRect(0, gy, size, 1);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;

  return { bumpMap, roughnessMap };
}

export function createVerticalWalnutMaps(maxAnisotropy: number, repeatX: number, repeatY: number) {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#a0a0a0';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#888888';
  rCtx.fillRect(0, 0, size, size);

  const strips = 12;
  const stripW = size / strips;
  for (let i = 0; i < strips; i++) {
    const x = i * stripW;
    bCtx.fillStyle = '#383838';
    bCtx.fillRect(x, 0, 1.5, size);
    for (let g = 0; g < 18; g++) {
      const gx = x + 2 + ((g * 5.7) % (stripW - 3));
      bCtx.fillStyle = g % 2 === 0 ? 'rgba(195,195,195,0.25)' : 'rgba(110,110,110,0.25)';
      bCtx.fillRect(gx, 0, 1.2, size);
      rCtx.fillStyle = g % 2 === 0 ? 'rgba(115,115,115,0.24)' : 'rgba(160,160,160,0.2)';
      rCtx.fillRect(gx, 0, 1.2, size);
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;

  return { bumpMap, roughnessMap };
}

export function createConcreteMicroMaps(maxAnisotropy: number, repeatX: number, repeatY: number) {
  const size = 512;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d')!;

  bCtx.fillStyle = '#929292';
  bCtx.fillRect(0, 0, size, size);
  rCtx.fillStyle = '#c4c4c4';
  rCtx.fillRect(0, 0, size, size);

  // Subtle architectural concrete micro-pitting and mineral fibers
  for (let i = 0; i < 4200; i++) {
    const px = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * size;
    const py = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * size;
    const r = 0.8 + (i % 3) * 0.7;
    bCtx.fillStyle = i % 3 === 0 ? 'rgba(55,55,55,0.35)' : 'rgba(205,205,205,0.25)';
    bCtx.fillRect(px, py, r, r);
    rCtx.fillStyle = i % 2 === 0 ? 'rgba(165,165,165,0.3)' : 'rgba(230,230,230,0.28)';
    rCtx.fillRect(px, py, r * 1.6, r * 1.6);
  }

  // Faint panel form-tie seams
  bCtx.fillStyle = 'rgba(40,40,40,0.45)';
  bCtx.fillRect(0, size / 2, size, 1.5);
  bCtx.fillRect(size / 2, 0, 1.5, size);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(repeatX, repeatY);
  bumpMap.anisotropy = maxAnisotropy;

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(repeatX, repeatY);
  roughnessMap.anisotropy = maxAnisotropy;

  return { bumpMap, roughnessMap };
}

export function createWaterRippleBumpMap(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const imgData = ctx.createImageData(size, size);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const idx = (y * size + x) * 4;
      const u = (x / size) * Math.PI * 2;
      const v = (y / size) * Math.PI * 2;
      const wave =
        Math.sin(u * 4 + Math.cos(v * 3)) * 0.4 +
        Math.cos(v * 6 - Math.sin(u * 2)) * 0.35 +
        Math.sin((u + v) * 8) * 0.25;
      const val = Math.round(128 + wave * 42);
      imgData.data[idx] = val;
      imgData.data[idx + 1] = val;
      imgData.data[idx + 2] = val;
      imgData.data[idx + 3] = 255;
    }
  }
  ctx.putImageData(imgData, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1.5);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createTerrainTexture(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createLinearGradient(0, 0, size, size);
  grad.addColorStop(0, '#364637');
  grad.addColorStop(0.5, '#3e4e39');
  grad.addColorStop(1, '#2f3d30');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 4000; i++) {
    const x = Math.abs((Math.sin(i * 12.9898) * 43758.5453) % 1) * size;
    const y = Math.abs((Math.sin(i * 78.233) * 43758.5453) % 1) * size;
    const r = 1 + (i % 4);
    ctx.fillStyle =
      i % 5 === 0
        ? 'rgba(84, 92, 80, 0.35)'
        : i % 3 === 0
          ? 'rgba(38, 54, 36, 0.38)'
          : 'rgba(78, 94, 62, 0.3)';
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 8);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createWarmTimberTexture(maxAnisotropy: number) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#a5764c';
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 16; i++) {
    const y = (i * size) / 16;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(130, 88, 52, 0.32)' : 'rgba(186, 138, 92, 0.24)';
    ctx.fillRect(0, y, size, size / 16 - 1);
    ctx.fillStyle = 'rgba(70, 44, 24, 0.45)';
    ctx.fillRect(0, y, size, 1);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAnisotropy;
  return tex;
}

export function createSoftShadowTexture() {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;

  const grad = ctx.createRadialGradient(size / 2, size / 2, 16, size / 2, size / 2, size / 2);
  grad.addColorStop(0, 'rgba(8, 12, 16, 0.65)');
  grad.addColorStop(0.55, 'rgba(8, 12, 16, 0.25)');
  grad.addColorStop(1, 'rgba(8, 12, 16, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createFirBarkTextures(maxAnisotropy: number) {
  const size = 256;
  const colorCanvas = document.createElement('canvas');
  colorCanvas.width = size;
  colorCanvas.height = size;
  const ctx = colorCanvas.getContext('2d')!;

  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d')!;

  ctx.fillStyle = '#3d2d22';
  ctx.fillRect(0, 0, size, size);
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);

  for (let i = 0; i < 180; i++) {
    const x = Math.abs((Math.sin(i * 17.13) * 43758.54) % 1) * size;
    const y = Math.abs((Math.sin(i * 91.7) * 43758.54) % 1) * size;
    const w = 2 + (i % 5);
    const h = 16 + (i % 34);
    ctx.fillStyle = i % 3 === 0 ? '#271c15' : i % 2 === 0 ? '#503b2c' : '#35261c';
    ctx.fillRect(x, y, w, h);
    bCtx.fillStyle = i % 3 === 0 ? '#2c2c2c' : '#cacaca';
    bCtx.fillRect(x, y, w, h);
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.anisotropy = maxAnisotropy;

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.anisotropy = maxAnisotropy;

  return { map, bumpMap };
}

export function createFirTwigFrondTexture(maxAnisotropy: number) {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d')!;
  ctx.clearRect(0, 0, size, size);

  const drawShoot = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    needleLen: number,
    needleCount: number,
    stemWidth: number
  ) => {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const angle = Math.atan2(dy, dx);

    // Draw individual fir needles radiating along both sides of the woody shoot
    for (let i = 0; i < needleCount; i++) {
      const t = i / needleCount;
      const sx = x0 + dx * t;
      const sy = y0 + dy * t;
      const taper = 1 - t * 0.42;

      for (const side of [-1, 1]) {
        const jitter = ((Math.sin(i * 12.7 + side * 3.1) + 1) * 0.5 - 0.5) * 0.25;
        const nAngle = angle + side * (0.68 + jitter);
        const len = needleLen * taper * (0.78 + ((i * 7) % 5) * 0.06);
        const nx = sx + Math.cos(nAngle) * len;
        const ny = sy + Math.sin(nAngle) * len;

        ctx.strokeStyle =
          i % 4 === 0 ? '#2b4728' : i % 3 === 0 ? '#3a5d32' : i % 2 === 0 ? '#1f371e' : '#4a6e3d';
        ctx.lineWidth = 2.6;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.lineTo(nx, ny);
        ctx.stroke();
      }
    }

    // Woody twig stem spine
    ctx.strokeStyle = '#523b28';
    ctx.lineWidth = stemWidth;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1, y1);
    ctx.stroke();
  };

  // Main central fir bough shoot
  drawShoot(256, 488, 256, 36, 56, 90, 6);

  // Secondary lateral fir sub-shoots fanning outward
  const branches: Array<[number, number, number, number, number, number]> = [
    [256, 420, 95, 295, 42, 46],
    [256, 415, 415, 290, 42, 46],
    [256, 330, 88, 200, 38, 42],
    [256, 325, 424, 196, 38, 42],
    [256, 235, 118, 122, 34, 34],
    [256, 230, 394, 118, 34, 34],
    [256, 150, 170, 68, 26, 24],
    [256, 148, 342, 66, 26, 24],
  ];

  for (const [x0, y0, x1, y1, nLen, nCnt] of branches) {
    drawShoot(x0, y0, x1, y1, nLen, nCnt, 3.5);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = maxAnisotropy;
  return tex;
}

