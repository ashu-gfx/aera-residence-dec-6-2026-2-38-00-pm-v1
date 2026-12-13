import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { Sky } from 'three/addons/objects/Sky.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import {
  createConcreteMicroMaps,
  createFirBarkTextures,
  createFirTwigFrondTexture,
  createHorizontalTeakMaps,
  createSoftShadowTexture,
  createTerrainTexture,
  createVerticalWalnutMaps,
  createWaterRippleBumpMap,
  detectSoftwareWebGL,
} from './webglUtils';

export type LightingPreset = 'dusk' | 'golden';

export interface AeraHouseController {
  setAzimuthDeg: (deg: number) => void;
  setLighting: (preset: LightingPreset) => void;
  loadModelFile: (file: File) => Promise<void>;
  clearCustomModel: () => void;
  resetView: () => void;
  dispose: () => void;
}

const _targetPos = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _sunVec = new THREE.Vector3();
const _color = new THREE.Color();

function terrainHeightAt(x: number, z: number): number {
  const distFromCenter = Math.hypot(x, z);
  // Keep a crisp flat pad directly around the villa & reflecting pool
  const padWeight = Math.exp(-(distFromCenter * distFromCenter) / 145);
  const gentleSlope = -z * 0.065 - Math.max(0, x - 9) * 0.03;
  const hills =
    Math.sin(x * 0.085) * Math.cos(z * 0.085) * 1.45 +
    Math.sin(x * 0.22 + 1.1) * Math.cos(z * 0.19) * 0.45;
  const backRidge = z < -10 ? Math.pow((-10 - z) * 0.14, 1.35) * 1.25 : 0;
  return (gentleSlope + hills + backRidge) * (1 - padWeight);
}

export function mountAeraHouseScene(
  container: HTMLElement,
  options: {
    onAzimuthChange?: (deg: number) => void;
    onWebGLError?: () => void;
  }
): AeraHouseController {
  const isSoftwareGl = detectSoftwareWebGL();
  const disposables: Array<{ dispose: () => void }> = [];

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
      alpha: false,
    });
  } catch {
    options.onWebGLError?.();
    return {
      setAzimuthDeg: () => {},
      setLighting: () => {},
      loadModelFile: async () => {},
      clearCustomModel: () => {},
      resetView: () => {},
      dispose: () => {},
    };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.62;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
  renderer.shadowMap.enabled = !isSoftwareGl;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const width = Math.max(container.clientWidth, 320);
  const height = Math.max(container.clientHeight, 240);
  renderer.setSize(width, height);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const duskFogColor = new THREE.Color('#6f8aa3');
  const goldenFogColor = new THREE.Color('#c9a482');
  scene.fog = new THREE.FogExp2('#6f8aa3', 0.0085);

  // --- Physical Atmospheric Sky Dome ---
  const sky = new Sky();
  sky.scale.setScalar(4500);
  scene.add(sky);
  const skyUniforms = sky.material.uniforms;
  skyUniforms['turbidity'].value = 5.5;
  skyUniforms['rayleigh'].value = 2.2;
  skyUniforms['mieCoefficient'].value = 0.005;
  skyUniforms['mieDirectionalG'].value = 0.82;

  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  let envRT: THREE.WebGLRenderTarget | null = null;

  const initialAspect = width / height;
  const baseFov = initialAspect < 1.1 ? Math.min(46, Math.round(35 / Math.max(initialAspect, 0.76))) : 35;
  const camera = new THREE.PerspectiveCamera(baseFov, initialAspect, 0.2, 300);
  const baseTarget = new THREE.Vector3(0.4, 2.55, 0.2);
  const defaultAzimuthRad = THREE.MathUtils.degToRad(-28);
  const startRadius = 26.8;
  camera.position.set(
    baseTarget.x + Math.sin(defaultAzimuthRad) * startRadius,
    5.4,
    baseTarget.z + Math.cos(defaultAzimuthRad) * startRadius
  );

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(baseTarget);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.06;
  controls.enablePan = false;
  controls.minDistance = 12;
  controls.maxDistance = 46;
  controls.minPolarAngle = THREE.MathUtils.degToRad(26);
  controls.maxPolarAngle = THREE.MathUtils.degToRad(87);

  // --- Realistic Sun & Sky Bounce Lighting Rig ---
  const hemiLight = new THREE.HemisphereLight('#a6c5e0', '#384136', 0.95);
  scene.add(hemiLight);

  const sunLight = new THREE.DirectionalLight('#ffd6b3', 3.4);
  sunLight.castShadow = !isSoftwareGl;
  sunLight.shadow.mapSize.set(2048, 2048);
  sunLight.shadow.camera.near = 2;
  sunLight.shadow.camera.far = 85;
  sunLight.shadow.camera.left = -22;
  sunLight.shadow.camera.right = 22;
  sunLight.shadow.camera.top = 18;
  sunLight.shadow.camera.bottom = -18;
  sunLight.shadow.bias = -0.0003;
  sunLight.shadow.normalBias = 0.018;
  scene.add(sunLight);

  // Subtle cool sky rim fill from opposite horizon
  const skyFillLight = new THREE.DirectionalLight('#7ea8cf', 0.7);
  skyFillLight.position.set(18, 12, -16);
  scene.add(skyFillLight);

  // Warm interior architectural lights glowing onto timber terrace & glass
  const interiorWarm1 = new THREE.PointLight('#ffaa50', 11.0, 16, 1.5);
  interiorWarm1.position.set(-4.3, 2.2, 2.0);
  scene.add(interiorWarm1);

  const interiorWarm2 = new THREE.PointLight('#ffb96b', 9.0, 15, 1.5);
  interiorWarm2.position.set(2.5, 1.85, 0.2);
  scene.add(interiorWarm2);

  const interiorWarm3 = new THREE.PointLight('#ffbd75', 7.5, 14, 1.5);
  interiorWarm3.position.set(1.8, 4.6, 0.1);
  scene.add(interiorWarm3);

  const interiorWarm4 = new THREE.PointLight('#ffbd75', 6.5, 14, 1.5);
  interiorWarm4.position.set(-1.5, 7.0, 0.1);
  scene.add(interiorWarm4);

  function applySunAtmosphere(preset: LightingPreset) {
    const elevation = preset === 'dusk' ? 12.5 : 6.2;
    const azimuth = preset === 'dusk' ? -132 : -118;
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(azimuth);

    _sunVec.setFromSphericalCoords(1, phi, theta);
    skyUniforms['sunPosition'].value.copy(_sunVec);

    if (preset === 'dusk') {
      skyUniforms['turbidity'].value = 4.2;
      skyUniforms['rayleigh'].value = 2.05;
      skyUniforms['mieCoefficient'].value = 0.005;
      skyUniforms['mieDirectionalG'].value = 0.82;
      sunLight.color.set('#ffe2c4');
      sunLight.intensity = 3.2;
      hemiLight.color.set('#9ec2e3');
      hemiLight.groundColor.set('#374035');
      hemiLight.intensity = 0.95;
      renderer.toneMappingExposure = 0.65;
      interiorWarm1.intensity = 12.0;
      interiorWarm2.intensity = 9.5;
      interiorWarm3.intensity = 8.0;
      interiorWarm4.intensity = 7.0;
    } else {
      skyUniforms['turbidity'].value = 8.5;
      skyUniforms['rayleigh'].value = 3.1;
      skyUniforms['mieCoefficient'].value = 0.009;
      skyUniforms['mieDirectionalG'].value = 0.88;
      sunLight.color.set('#ffbe78');
      sunLight.intensity = 4.1;
      hemiLight.color.set('#ffd5b0');
      hemiLight.groundColor.set('#453c31');
      hemiLight.intensity = 1.05;
      renderer.toneMappingExposure = 0.6;
      interiorWarm1.intensity = 8.0;
      interiorWarm2.intensity = 6.5;
      interiorWarm3.intensity = 5.5;
      interiorWarm4.intensity = 5.0;
    }

    sunLight.position.copy(_sunVec).multiplyScalar(38);

    // Bake realistic sky IBL reflection onto glass, water, bronze & concrete
    sky.visible = true;
    const prevEnv = envRT;
    envRT = pmremGenerator.fromScene(sky as unknown as THREE.Scene, 0.04);
    scene.environment = envRT.texture;
    if (prevEnv) prevEnv.dispose();
  }

  // --- Render Lifecycle Hooks ---
  let targetAzimuthDeg: number | null = null;
  let currentLighting: LightingPreset = 'dusk';
  let frameId = 0;
  let renderBusy = false;
  let renderDirty = false;
  let disposed = false;
  const clock = new THREE.Clock();

  function afterDraw(cb: () => void) {
    const gl = renderer.getContext() as WebGL2RenderingContext;
    if (!gl.fenceSync) {
      frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        frameId = window.setTimeout(cb, 80);
      }
    };
    frameId = window.setTimeout(poll, 5);
  }

  function requestRender() {
    if (disposed) return;
    if (renderBusy) {
      renderDirty = true;
      return;
    }
    renderBusy = true;
    frameId = requestAnimationFrame(() => {
      if (disposed) return;
      renderDirty = false;
      const delta = Math.min(clock.getDelta(), 0.05);
      let needsAnotherFrame = false;

      if (targetAzimuthDeg !== null) {
        const dx = camera.position.x - controls.target.x;
        const dz = camera.position.z - controls.target.z;
        const distXZ = Math.max(6, Math.hypot(dx, dz));
        const currentAz = Math.atan2(dx, dz);
        const desiredAz = THREE.MathUtils.degToRad(targetAzimuthDeg);

        let diff = desiredAz - currentAz;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;

        const nextAz = currentAz + diff * (1 - Math.exp(-10 * delta));
        _targetPos.set(
          controls.target.x + Math.sin(nextAz) * distXZ,
          THREE.MathUtils.damp(camera.position.y, 5.4, 6, delta),
          controls.target.z + Math.cos(nextAz) * distXZ
        );
        camera.position.copy(_targetPos);

        if (Math.abs(diff) < 0.004) {
          targetAzimuthDeg = null;
        } else {
          needsAnotherFrame = true;
        }
      }

      if (scene.fog instanceof THREE.FogExp2) {
        const targetFog = currentLighting === 'dusk' ? duskFogColor : goldenFogColor;
        scene.fog.color.lerp(targetFog, 1 - Math.exp(-5 * delta));
      }

      const controlsChanged = controls.update();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (renderDirty || needsAnotherFrame || controlsChanged) {
          requestRender();
        }
      };

      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  }

  // --- Load User Textures + Generate Procedural PBR Bump/Roughness Maps ---
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const textureLoader = new THREE.TextureLoader();

  const loadTex = (url: string, repeatX: number, repeatY: number) => {
    const tex = textureLoader.load(url, () => requestRender());
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
    tex.anisotropy = maxAniso;
    disposables.push(tex);
    return tex;
  };

  const fiberConcreteTex = loadTex('/assets/aistudio/fiber01_65700c75.png', 3.5, 2.2);
  const teakSlatTex = loadTex('/assets/aistudio/dr55rfvf_1df5f5b1.png', 1.6, 2.4);
  const teakDeckTex = loadTex('/assets/aistudio/dr55rfvf_1df5f5b1.png', 3.2, 3.2);
  const walnutTex = loadTex('/assets/aistudio/2sszaw32_70b528d4.png', 1.5, 1.5);

  const concreteMaps = createConcreteMicroMaps(maxAniso, 3.5, 2.2);
  const teakWallMaps = createHorizontalTeakMaps(maxAniso, 1.6, 2.4);
  const teakDeckMaps = createHorizontalTeakMaps(maxAniso, 3.2, 3.2);
  const walnutMaps = createVerticalWalnutMaps(maxAniso, 1.5, 1.5);
  const waterBump = createWaterRippleBumpMap(maxAniso);
  const terrainTex = createTerrainTexture(maxAniso);
  const shadowTex = createSoftShadowTexture();
  const firBarkTex = createFirBarkTextures(maxAniso);
  const firTwigTex = createFirTwigFrondTexture(maxAniso);

  disposables.push(
    concreteMaps.bumpMap,
    concreteMaps.roughnessMap,
    teakWallMaps.bumpMap,
    teakWallMaps.roughnessMap,
    teakDeckMaps.bumpMap,
    teakDeckMaps.roughnessMap,
    walnutMaps.bumpMap,
    walnutMaps.roughnessMap,
    waterBump,
    terrainTex,
    shadowTex,
    firBarkTex.map,
    firBarkTex.bumpMap,
    firTwigTex
  );

  // --- Physically-Based Architectural Materials with Procedural Bump & Roughness ---
  const concreteMat = new THREE.MeshStandardMaterial({
    map: fiberConcreteTex,
    bumpMap: concreteMaps.bumpMap,
    bumpScale: 0.032,
    roughnessMap: concreteMaps.roughnessMap,
    color: '#e3e1de',
    roughness: 0.85,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });

  const horizontalTeakMat = new THREE.MeshStandardMaterial({
    map: teakSlatTex,
    bumpMap: teakWallMaps.bumpMap,
    bumpScale: 0.045,
    roughnessMap: teakWallMaps.roughnessMap,
    color: '#d9b899',
    roughness: 0.78,
    metalness: 0.04,
    envMapIntensity: 0.7,
  });

  const deckTeakMat = new THREE.MeshStandardMaterial({
    map: teakDeckTex,
    bumpMap: teakDeckMaps.bumpMap,
    bumpScale: 0.04,
    roughnessMap: teakDeckMaps.roughnessMap,
    color: '#d0aa88',
    roughness: 0.82,
    metalness: 0.03,
    envMapIntensity: 0.65,
  });

  const walnutMat = new THREE.MeshStandardMaterial({
    map: walnutTex,
    bumpMap: walnutMaps.bumpMap,
    bumpScale: 0.024,
    roughnessMap: walnutMaps.roughnessMap,
    color: '#b87b52',
    roughness: 0.52,
    metalness: 0.06,
    envMapIntensity: 0.85,
  });

  const bronzeMullionMat = new THREE.MeshStandardMaterial({
    color: '#251a14',
    roughness: 0.28,
    metalness: 0.85,
    envMapIntensity: 1.2,
  });

  const interiorFloorMat = new THREE.MeshStandardMaterial({
    color: '#d8d4ce',
    roughness: 0.45,
    metalness: 0.04,
    emissive: '#3b2410',
    emissiveIntensity: 0.12,
  });

  const interiorWallMat = new THREE.MeshStandardMaterial({
    color: '#eae7e1',
    roughness: 0.82,
    metalness: 0.02,
    emissive: '#4d3115',
    emissiveIntensity: 0.16,
  });

  const lampGlowMat = new THREE.MeshStandardMaterial({
    color: '#fff4df',
    emissive: '#ffb85e',
    emissiveIntensity: 2.6,
    roughness: 0.35,
  });

  const architecturalGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#c8e0ee',
    metalness: 0.14,
    roughness: 0.04,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.4 : 0.88,
    ior: 1.52,
    thickness: 0.18,
    reflectivity: 0.95,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.55,
    depthWrite: false,
  });

  const balustradeGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#b4d3e6',
    metalness: 0.16,
    roughness: 0.05,
    transparent: true,
    opacity: 0.44,
    clearcoat: 1.0,
    envMapIntensity: 1.45,
    depthWrite: false,
  });

  const poolWaterMat = new THREE.MeshPhysicalMaterial({
    color: '#27434d',
    roughness: 0.05,
    metalness: 0.2,
    bumpMap: waterBump,
    bumpScale: 0.018,
    clearcoat: 1.0,
    clearcoatRoughness: 0.03,
    envMapIntensity: 1.75,
  });

  disposables.push(
    concreteMat,
    horizontalTeakMat,
    deckTeakMat,
    walnutMat,
    bronzeMullionMat,
    interiorFloorMat,
    interiorWallMat,
    lampGlowMat,
    architecturalGlassMat,
    balustradeGlassMat,
    poolWaterMat
  );

  // --- Sculpted Alpine Mountain Meadow Terrain ---
  const terrainGeo = new THREE.PlaneGeometry(160, 160, 80, 80);
  terrainGeo.rotateX(-Math.PI / 2);
  const posAttr = terrainGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    posAttr.setY(i, terrainHeightAt(posAttr.getX(i), posAttr.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({
    map: terrainTex,
    roughness: 0.94,
    metalness: 0.02,
    envMapIntensity: 0.45,
  });
  const terrain = new THREE.Mesh(terrainGeo, terrainMat);
  terrain.receiveShadow = true;
  scene.add(terrain);
  disposables.push(terrainGeo, terrainMat);

  // Architectural gravel plinth surround beneath deck
  const gravelGeo = new THREE.BoxGeometry(19.5, 0.12, 12.8);
  const gravelMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.roughnessMap,
    bumpMap: concreteMaps.bumpMap,
    bumpScale: 0.04,
    color: '#9a9c99',
    roughness: 0.95,
  });
  const gravelPad = new THREE.Mesh(gravelGeo, gravelMat);
  gravelPad.position.set(0.8, 0.02, 0.8);
  gravelPad.receiveShadow = true;
  scene.add(gravelPad);
  disposables.push(gravelGeo, gravelMat);

  // --- High-Detail Botanical Forest: Existing Fir Saplings + New Medium Fir Trees (Mixed Randomly) ---
  const treePositions: Array<{ x: number; z: number; scale: number; rot: number; variant: number }> = [];
  for (let i = 0; i < 112; i++) {
    // Pseudo-random golden-angle + jittered radial scatter across hillside
    const rand1 = Math.abs((Math.sin(i * 12.9898 + 4.1) * 43758.5453) % 1);
    const rand2 = Math.abs((Math.sin(i * 78.233 + 9.7) * 43758.5453) % 1);
    const rand3 = Math.abs((Math.sin(i * 39.425 + 2.3) * 43758.5453) % 1);

    const angle = (i * 2.39996 + (rand1 - 0.5) * 0.45) % (Math.PI * 2);
    const radius = 15.5 + rand2 * 44;
    const tx = Math.cos(angle) * radius;
    const tz = Math.sin(angle) * radius;
    if (tz > 4.5 && Math.abs(tx) < 15.5) continue;
    if (Math.abs(tx) < 11.5 && Math.abs(tz) < 9.5) continue;

    treePositions.push({
      x: tx,
      z: tz,
      scale: 0.85 + rand3 * 0.65,
      rot: rand1 * Math.PI * 2,
      variant: Math.floor(rand2 * 6) % 6, // 0..2 = existing fir_sapling, 3..5 = new fir_sapling_medium
    });
  }

  const firBranchesMat = new THREE.MeshStandardMaterial({
    map: firBarkTex.map,
    bumpMap: firBarkTex.bumpMap,
    bumpScale: 0.03,
    roughness: 0.92,
    metalness: 0.02,
  });

  const firDeadBranchesMat = new THREE.MeshStandardMaterial({
    map: firBarkTex.map,
    bumpMap: firBarkTex.bumpMap,
    bumpScale: 0.035,
    color: '#7a6a5c',
    roughness: 0.96,
    metalness: 0.01,
  });

  const firTwigsMat = new THREE.MeshStandardMaterial({
    map: firTwigTex,
    alphaTest: 0.34,
    side: THREE.DoubleSide,
    roughness: 0.74,
    metalness: 0.02,
    envMapIntensity: 0.65,
  });
  disposables.push(firBranchesMat, firDeadBranchesMat, firTwigsMat);

  function buildFirVariantGeometries(seed: number, isMedium: boolean) {
    const branchGeos: THREE.BufferGeometry[] = [];
    const deadBranchGeos: THREE.BufferGeometry[] = [];
    const twigGeos: THREE.BufferGeometry[] = [];

    const height = isMedium ? 10.6 + seed * 0.85 : 7.4 + seed * 0.65;
    const swayScale = isMedium ? 0.22 : 0.14;

    // Curved organic main trunk
    const trunkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(
        Math.sin(seed * 2.1 + (isMedium ? 1.5 : 0)) * swayScale,
        height * 0.35,
        Math.cos(seed * 1.7) * swayScale * 0.85
      ),
      new THREE.Vector3(
        -Math.sin(seed * 1.4 + (isMedium ? 2.2 : 0)) * swayScale,
        height * 0.72,
        Math.sin(seed * 2.3) * swayScale
      ),
      new THREE.Vector3(0.06, height, -0.05),
    ]);
    const trunkGeo = new THREE.TubeGeometry(trunkCurve, 12, isMedium ? 0.2 : 0.14, 7, false);
    const tPos = trunkGeo.attributes.position;
    for (let i = 0; i < tPos.count; i++) {
      const y = tPos.getY(i);
      const t = THREE.MathUtils.clamp(y / height, 0, 1);
      const center = trunkCurve.getPoint(t);
      const taper = 1 - t * 0.86;
      tPos.setX(i, center.x + (tPos.getX(i) - center.x) * taper);
      tPos.setZ(i, center.z + (tPos.getZ(i) - center.z) * taper);
    }
    trunkGeo.computeVertexNormals();
    branchGeos.push(trunkGeo);

    // Lower bare dead branches for medium mature firs (matching fir_sapling_medium_branches_dead)
    if (isMedium) {
      const deadCount = 9;
      for (let d = 0; d < deadCount; d++) {
        const yDead = 1.05 + (d / deadCount) * 1.85;
        const az = d * 2.15 + seed * 1.3;
        const dirX = Math.cos(az);
        const dirZ = Math.sin(az);
        const dLen = 0.85 + (d % 3) * 0.38;
        const trunkPt = trunkCurve.getPoint(THREE.MathUtils.clamp(yDead / height, 0, 1));
        const dCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(trunkPt.x, yDead, trunkPt.z),
          new THREE.Vector3(trunkPt.x + dirX * dLen * 0.55, yDead - 0.16, trunkPt.z + dirZ * dLen * 0.55),
          new THREE.Vector3(trunkPt.x + dirX * dLen, yDead - 0.28, trunkPt.z + dirZ * dLen),
        ]);
        const dGeo = new THREE.TubeGeometry(dCurve, 4, 0.026, 4, false);
        deadBranchGeos.push(dGeo);
      }
    }

    // Radiating drooping conifer boughs & layered alpha-cutout needle fronds
    const tiers = isMedium ? 12 : 9;
    const startY = isMedium ? 2.65 : 1.25;
    for (let tier = 0; tier < tiers; tier++) {
      const tierT = tier / (tiers - 1);
      const yBase = startY + tierT * (height - startY - 0.45);
      const boughCount = tier < 4 ? 5 : tier < 8 ? 4 : 3;
      const baseSpan = isMedium ? 3.05 : 2.15;
      const boughLen = (1 - tierT * 0.78) * (baseSpan + (seed % 2) * 0.28);

      for (let b = 0; b < boughCount; b++) {
        const az = (b / boughCount) * Math.PI * 2 + tier * 0.85 + seed * 1.2;
        const dirX = Math.cos(az);
        const dirZ = Math.sin(az);
        const trunkPt = trunkCurve.getPoint(THREE.MathUtils.clamp(yBase / height, 0, 1));

        const bCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(trunkPt.x, yBase, trunkPt.z),
          new THREE.Vector3(
            trunkPt.x + dirX * boughLen * 0.55,
            yBase - 0.22 * (1 - tierT * 0.6),
            trunkPt.z + dirZ * boughLen * 0.55
          ),
          new THREE.Vector3(
            trunkPt.x + dirX * boughLen,
            yBase - 0.1 * (1 - tierT * 0.5) + 0.14,
            trunkPt.z + dirZ * boughLen
          ),
        ]);
        const bGeo = new THREE.TubeGeometry(
          bCurve,
          4,
          (isMedium ? 0.048 : 0.036) * (1 - tierT * 0.55),
          5,
          false
        );
        branchGeos.push(bGeo);

        for (const tilt of [-0.34, 0.38]) {
          const frondW = boughLen * 0.94;
          const frondH = boughLen * 1.06;
          const card = new THREE.PlaneGeometry(frondW, frondH, 2, 2);
          const cPos = card.attributes.position;
          for (let k = 0; k < cPos.count; k++) {
            const lx = cPos.getX(k);
            const ly = cPos.getY(k);
            cPos.setZ(k, -Math.abs(lx) * 0.16 - (ly / frondH) * 0.1);
          }
          card.translate(0, frondH * 0.45, 0);
          card.rotateX(Math.PI * 0.46 + (tierT - 0.5) * 0.25);
          card.rotateZ(tilt);
          card.rotateY(-az + Math.PI / 2);
          card.translate(trunkPt.x + dirX * 0.15, yBase, trunkPt.z + dirZ * 0.15);
          card.computeVertexNormals();
          twigGeos.push(card);
        }
      }
    }

    // Crown apex tuft
    for (let c = 0; c < 3; c++) {
      const topCard = new THREE.PlaneGeometry(isMedium ? 1.15 : 0.9, isMedium ? 1.65 : 1.35);
      topCard.translate(0, 0.6, 0);
      topCard.rotateY((c / 3) * Math.PI);
      topCard.translate(0.05, height - 0.7, -0.04);
      twigGeos.push(topCard);
    }

    const mergedBranches = mergeGeometries(branchGeos, false);
    const mergedTwigs = mergeGeometries(twigGeos, false);
    const mergedDead = deadBranchGeos.length > 0 ? mergeGeometries(deadBranchGeos, false) : null;
    branchGeos.forEach((g) => g.dispose());
    twigGeos.forEach((g) => g.dispose());
    deadBranchGeos.forEach((g) => g.dispose());
    return { branchesGeo: mergedBranches, twigsGeo: mergedTwigs, deadGeo: mergedDead };
  }

  const proceduralTreeGroup = new THREE.Group();
  scene.add(proceduralTreeGroup);

  // Variants 0..2: existing fir_sapling; Variants 3..5: new fir_sapling_medium
  const variantCount = 6;
  const variantBuckets: Array<Array<{ x: number; z: number; scale: number; rot: number }>> =
    Array.from({ length: variantCount }, () => []);
  treePositions.forEach((tp) => variantBuckets[tp.variant].push(tp));

  for (let v = 0; v < variantCount; v++) {
    const bucket = variantBuckets[v];
    if (bucket.length === 0) continue;
    const isMedium = v >= 3;
    const { branchesGeo, twigsGeo, deadGeo } = buildFirVariantGeometries(v % 3, isMedium);
    disposables.push(branchesGeo, twigsGeo);
    if (deadGeo) disposables.push(deadGeo);

    const branchesInst = new THREE.InstancedMesh(branchesGeo, firBranchesMat, bucket.length);
    branchesInst.castShadow = !isSoftwareGl;
    branchesInst.receiveShadow = true;

    const twigsInst = new THREE.InstancedMesh(twigsGeo, firTwigsMat, bucket.length);
    twigsInst.castShadow = !isSoftwareGl;
    twigsInst.receiveShadow = true;

    const deadInst = deadGeo
      ? new THREE.InstancedMesh(deadGeo, firDeadBranchesMat, bucket.length)
      : null;
    if (deadInst) {
      deadInst.castShadow = !isSoftwareGl;
      deadInst.receiveShadow = true;
    }

    bucket.forEach((tp, idx) => {
      const ty = terrainHeightAt(tp.x, tp.z) - 0.18;
      _dummy.position.set(tp.x, ty, tp.z);
      _dummy.rotation.set(0, tp.rot, 0);
      _dummy.scale.set(tp.scale, tp.scale, tp.scale);
      _dummy.updateMatrix();
      branchesInst.setMatrixAt(idx, _dummy.matrix);
      twigsInst.setMatrixAt(idx, _dummy.matrix);
      deadInst?.setMatrixAt(idx, _dummy.matrix);

      _color.setHSL(
        (isMedium ? 0.25 : 0.29) + (idx % 5) * 0.015,
        0.22,
        (isMedium ? 0.78 : 0.86) + (idx % 4) * 0.05
      );
      twigsInst.setColorAt(idx, _color);
    });

    branchesInst.instanceMatrix.needsUpdate = true;
    branchesInst.computeBoundingSphere();
    twigsInst.instanceMatrix.needsUpdate = true;
    if (twigsInst.instanceColor) twigsInst.instanceColor.needsUpdate = true;
    twigsInst.computeBoundingSphere();
    proceduralTreeGroup.add(branchesInst);
    proceduralTreeGroup.add(twigsInst);

    if (deadInst) {
      deadInst.instanceMatrix.needsUpdate = true;
      deadInst.computeBoundingSphere();
      proceduralTreeGroup.add(deadInst);
    }
  }

  // Scattered alpine boulders framing the yard
  const rockGeo = new THREE.DodecahedronGeometry(0.55, 1);
  const rockMat = new THREE.MeshStandardMaterial({
    map: concreteMaps.roughnessMap,
    bumpMap: concreteMaps.bumpMap,
    bumpScale: 0.06,
    color: '#5c6266',
    roughness: 0.92,
  });
  const rocks = new THREE.InstancedMesh(rockGeo, rockMat, 26);
  rocks.castShadow = !isSoftwareGl;
  rocks.receiveShadow = true;
  for (let r = 0; r < 26; r++) {
    const angle = r * 0.52;
    const rad = 11.2 + (r % 5) * 2.1;
    const rx = Math.cos(angle) * rad;
    const rz = Math.sin(angle) * rad;
    const ry = terrainHeightAt(rx, rz);
    const sc = 0.55 + (r % 4) * 0.28;
    _dummy.position.set(rx, ry + 0.1, rz);
    _dummy.rotation.set(r * 0.7, r * 1.3, r * 0.4);
    _dummy.scale.set(sc * 1.4, sc * 0.65, sc);
    _dummy.updateMatrix();
    rocks.setMatrixAt(r, _dummy.matrix);
  }
  rocks.instanceMatrix.needsUpdate = true;
  rocks.computeBoundingSphere();
  scene.add(rocks);
  disposables.push(rockGeo, rockMat);

  // --- Minimal Modern Villa House Group (Replicated from Minimal_Modern_Villa_House_N101225) ---
  const villa = new THREE.Group();
  scene.add(villa);

  const addBox = (
    w: number,
    h: number,
    d: number,
    mat: THREE.Material,
    x: number,
    y: number,
    z: number,
    castShadow = true,
    receiveShadow = true,
    renderOrder = 0
  ) => {
    const geo = new THREE.BoxGeometry(w, h, d);
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    mesh.renderOrder = renderOrder;
    villa.add(mesh);
    disposables.push(geo);
    return mesh;
  };

  // Soft contact shadow directly beneath the villa footprint
  const contactGeo = new THREE.PlaneGeometry(24, 15);
  contactGeo.rotateX(-Math.PI / 2);
  const contactMat = new THREE.MeshBasicMaterial({
    map: shadowTex,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  });
  const contactShadow = new THREE.Mesh(contactGeo, contactMat);
  contactShadow.position.set(0.5, 0.085, 0.6);
  villa.add(contactShadow);
  disposables.push(contactGeo, contactMat);

  // 1. TIMBER DECK PLATFORM, STEPS & REFLECTING POOL
  addBox(6.8, 0.42, 7.6, deckTeakMat, -4.4, 0.21, 1.5);
  for (let s = 0; s < 4; s++) {
    addBox(1.15, 0.1 + s * 0.08, 1.25, deckTeakMat, -0.45 - s * 0.22, 0.05 + s * 0.04, 2.35);
  }
  addBox(9.2, 0.22, 5.4, deckTeakMat, 3.2, 0.11, 0.8);
  addBox(7.2, 0.36, 0.28, deckTeakMat, 3.6, 0.18, 3.36);
  addBox(7.2, 0.36, 0.28, deckTeakMat, 3.6, 0.18, 1.94);
  addBox(0.28, 0.36, 1.7, deckTeakMat, 0.14, 0.18, 2.65);
  addBox(0.28, 0.36, 1.7, deckTeakMat, 7.06, 0.18, 2.65);
  addBox(6.65, 0.05, 1.15, poolWaterMat, 3.6, 0.24, 2.65, false, true);
  addBox(3.4, 0.28, 1.6, deckTeakMat, 9.1, 0.2, -1.5);

  // 2. LEFT DOUBLE-HEIGHT TIMBER-AND-GLASS PAVILION
  const pierZs = [-1.9, -0.1, 1.7];
  for (const pz of pierZs) {
    addBox(0.65, 4.45, 0.65, horizontalTeakMat, -7.45, 2.42, pz);
  }
  addBox(1.45, 4.45, 1.1, horizontalTeakMat, -6.95, 2.42, 4.55);
  addBox(0.75, 4.45, 0.75, horizontalTeakMat, -4.1, 2.42, 4.72);
  addBox(1.55, 4.45, 1.1, horizontalTeakMat, -1.9, 2.42, 4.55);

  addBox(7.6, 0.38, 7.8, horizontalTeakMat, -3.9, 4.82, 1.45);
  addBox(3.6, 0.36, 3.6, horizontalTeakMat, -0.1, 4.82, 1.55);

  // Double-height glass curtain walls of left pavilion
  addBox(5.6, 4.2, 0.05, architecturalGlassMat, -4.4, 2.52, 4.42, false, false, 3);
  addBox(0.05, 4.2, 6.2, architecturalGlassMat, -7.25, 2.52, 1.25, false, false, 3);
  addBox(0.05, 4.2, 6.2, architecturalGlassMat, -1.25, 2.52, 1.25, false, false, 3);

  const pavFrontMullionX = [-6.0, -5.1, -3.55, -2.8];
  for (const mx of pavFrontMullionX) {
    addBox(0.06, 4.24, 0.08, bronzeMullionMat, mx, 2.52, 4.44);
  }
  for (const ty of [1.45, 2.65, 3.75]) {
    addBox(5.8, 0.06, 0.08, bronzeMullionMat, -4.4, ty, 4.44);
    addBox(0.08, 0.06, 6.4, bronzeMullionMat, -7.25, ty, 1.25);
    addBox(0.08, 0.06, 6.4, bronzeMullionMat, -1.25, ty, 1.25);
  }

  // Pavilion interior mezzanine, furniture & glowing lamps
  addBox(5.6, 0.22, 5.2, interiorFloorMat, -4.3, 2.55, 1.5);
  addBox(5.8, 4.2, 0.28, walnutMat, -4.3, 2.5, -1.75);
  addBox(2.3, 0.45, 0.95, interiorWallMat, -4.7, 0.68, 1.8); // Living sofa
  addBox(1.1, 0.25, 0.65, walnutMat, -4.7, 0.56, 2.95); // Coffee table
  const pavLampGeo = new THREE.CylinderGeometry(0.22, 0.28, 0.36, 16);
  const pavLamp = new THREE.Mesh(pavLampGeo, lampGlowMat);
  pavLamp.position.set(-5.7, 2.15, 2.2);
  villa.add(pavLamp);
  disposables.push(pavLampGeo);

  // 3. MONOLITHIC CANTILEVERED CONCRETE C-FRAME
  addBox(0.45, 4.5, 4.8, concreteMat, -5.0, 6.45, -0.35);
  addBox(13.6, 0.44, 5.2, concreteMat, 1.6, 8.48, -0.25);
  addBox(0.48, 8.7, 5.2, concreteMat, 8.18, 4.35, -0.25);
  addBox(10.0, 0.34, 5.1, concreteMat, 3.4, 3.65, -0.2);
  addBox(12.8, 5.0, 0.35, concreteMat, 1.6, 6.0, -2.65);

  // 4. GROUND FLOOR GLAZED LIVING GALLERY
  addBox(8.8, 0.16, 4.4, interiorFloorMat, 3.1, 0.28, -0.5);
  addBox(8.8, 3.25, 0.3, interiorWallMat, 3.1, 1.9, -2.45);
  addBox(1.8, 3.25, 3.8, walnutMat, 0.2, 1.9, -0.6);
  addBox(2.6, 0.42, 0.9, walnutMat, 3.6, 0.8, -0.4); // Dining table
  addBox(8.6, 3.2, 0.05, architecturalGlassMat, 3.2, 1.9, 1.55, false, false, 3);
  for (let i = 0; i <= 6; i++) {
    addBox(0.06, 3.24, 0.08, bronzeMullionMat, -0.9 + i * 1.38, 1.9, 1.56);
  }
  addBox(8.7, 0.06, 0.08, bronzeMullionMat, 3.2, 3.46, 1.56);
  addBox(8.7, 0.06, 0.08, bronzeMullionMat, 3.2, 0.28, 1.56);

  // 5. 2ND & 3RD FLOOR GLAZING, WALNUT PANELS & HORIZONTAL LOUVER SHUTTERS
  addBox(12.2, 0.22, 4.5, concreteMat, 1.4, 6.04, -0.4);
  addBox(11.4, 2.05, 0.05, architecturalGlassMat, 1.2, 4.92, 0.85, false, false, 3);
  addBox(1.05, 2.1, 0.3, walnutMat, 2.25, 4.92, 0.72);
  addBox(0.95, 2.1, 0.3, walnutMat, -3.5, 4.92, 0.72);
  addBox(11.4, 0.06, 0.08, bronzeMullionMat, 1.2, 5.9, 0.87);
  addBox(11.4, 0.06, 0.08, bronzeMullionMat, 1.2, 3.88, 0.87);

  addBox(11.4, 2.1, 0.05, architecturalGlassMat, 1.2, 7.18, 0.85, false, false, 3);
  addBox(1.05, 2.15, 0.3, walnutMat, 2.25, 7.18, 0.72);
  addBox(11.4, 0.06, 0.08, bronzeMullionMat, 1.2, 8.22, 0.87);
  addBox(11.4, 0.06, 0.08, bronzeMullionMat, 1.2, 6.18, 0.87);

  // Subtle recessed architectural soffit downlights under cantilevered eaves
  const downlightGeo = new THREE.CylinderGeometry(0.11, 0.11, 0.03, 12);
  disposables.push(downlightGeo);
  for (const dx of [-5.8, -3.5, -1.2, 1.5, 4.2, 6.8]) {
    const dl = new THREE.Mesh(downlightGeo, lampGlowMat);
    dl.position.set(dx, dx < -0.5 ? 4.62 : 3.47, dx < -0.5 ? 3.8 : 1.9);
    villa.add(dl);
  }

  // Precision Slatted Walnut Louver Panels (InstancedMesh)
  const louverSpecs = [
    { x: -0.35, y: 4.92, w: 1.9, h: 2.02 },
    { x: 4.2, y: 4.92, w: 2.5, h: 2.02 },
    { x: -3.7, y: 7.18, w: 0.9, h: 2.05 },
    { x: -2.4, y: 7.18, w: 0.9, h: 2.05 },
    { x: 0.45, y: 7.18, w: 1.05, h: 2.05 },
    { x: 4.9, y: 7.18, w: 2.4, h: 2.05 },
  ];

  const slatsPerPanel = 24;
  const totalSlats = louverSpecs.length * slatsPerPanel;
  const slatGeo = new THREE.BoxGeometry(1, 0.032, 0.065);
  const louvers = new THREE.InstancedMesh(slatGeo, walnutMat, totalSlats);
  louvers.castShadow = !isSoftwareGl;
  louvers.receiveShadow = true;

  let slatIdx = 0;
  for (const spec of louverSpecs) {
    addBox(0.05, spec.h, 0.08, bronzeMullionMat, spec.x - spec.w / 2, spec.y, 0.96);
    addBox(0.05, spec.h, 0.08, bronzeMullionMat, spec.x + spec.w / 2, spec.y, 0.96);
    addBox(spec.w, 0.05, 0.08, bronzeMullionMat, spec.x, spec.y + spec.h / 2, 0.96);
    addBox(spec.w, 0.05, 0.08, bronzeMullionMat, spec.x, spec.y - spec.h / 2, 0.96);

    for (let s = 0; s < slatsPerPanel; s++) {
      const sy = spec.y - spec.h / 2 + 0.07 + (s / (slatsPerPanel - 1)) * (spec.h - 0.14);
      _dummy.position.set(spec.x, sy, 0.96);
      _dummy.rotation.set(0.18, 0, 0);
      _dummy.scale.set(spec.w - 0.06, 1, 1);
      _dummy.updateMatrix();
      louvers.setMatrixAt(slatIdx++, _dummy.matrix);
    }
  }
  louvers.instanceMatrix.needsUpdate = true;
  louvers.computeBoundingSphere();
  villa.add(louvers);
  disposables.push(slatGeo);

  // 6. CANTILEVERED GLASS BALCONY BALUSTRADES
  addBox(9.6, 0.85, 0.04, balustradeGlassMat, 3.3, 4.24, 2.25, false, false, 4);
  addBox(9.64, 0.035, 0.06, bronzeMullionMat, 3.3, 4.67, 2.25, false, false, 5);
  addBox(0.04, 0.85, 1.4, balustradeGlassMat, 8.1, 4.24, 1.55, false, false, 4);

  addBox(6.8, 0.85, 0.04, balustradeGlassMat, -3.5, 5.42, 4.95, false, false, 4);
  addBox(6.84, 0.035, 0.06, bronzeMullionMat, -3.5, 5.85, 4.95, false, false, 5);
  addBox(0.04, 0.85, 4.2, balustradeGlassMat, -6.9, 5.42, 2.85, false, false, 4);
  addBox(0.06, 0.035, 4.24, bronzeMullionMat, -6.9, 5.85, 2.85, false, false, 5);
  addBox(2.4, 0.85, 0.04, balustradeGlassMat, 0.9, 5.42, 3.15, false, false, 4);
  addBox(0.04, 0.85, 1.8, balustradeGlassMat, -0.1, 5.42, 4.05, false, false, 4);

  // Initialize physical sun sky & bake sky IBL
  applySunAtmosphere('dusk');

  if (!isSoftwareGl) {
    renderer.compile(scene, camera);
  }

  const onControlsStart = () => {
    targetAzimuthDeg = null;
  };
  const onControlsChange = () => {
    const dx = camera.position.x - controls.target.x;
    const dz = camera.position.z - controls.target.z;
    let deg = THREE.MathUtils.radToDeg(Math.atan2(dx, dz));
    if (deg < 0) deg += 360;
    options.onAzimuthChange?.(Math.round(deg));
    requestRender();
  };

  controls.addEventListener('start', onControlsStart);
  controls.addEventListener('change', onControlsChange);

  const onResize = () => {
    if (disposed) return;
    const w = Math.max(container.clientWidth, 320);
    const h = Math.max(container.clientHeight, 240);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    requestRender();
  };
  const resizeObserver = new ResizeObserver(onResize);
  resizeObserver.observe(container);

  const onContextLost = (e: Event) => {
    e.preventDefault();
    options.onWebGLError?.();
  };
  renderer.domElement.addEventListener('webglcontextlost', onContextLost);

  options.onAzimuthChange?.(332);
  requestRender();

  // --- Custom .glb / .gltf / .obj Model & Multi-Pack Forest Loader ---
  let customModelGroup: THREE.Group | null = null;
  let customTreesGroup: THREE.Group | null = null;
  const customTreeVariants: Array<Array<{ geo: THREE.BufferGeometry; mat: THREE.Material }>> = [];

  const disposeObjectTree = (root: THREE.Object3D) => {
    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => m?.dispose());
      }
    });
  };

  const attachCustomForestFromGLTF = (root: THREE.Group, isMediumPack: boolean) => {
    // Group meshes belonging to each tree cluster in the GLB pack (e.g. X=0, X=1/2 or X=5/10)
    const clusters = new Map<string, Array<{ geo: THREE.BufferGeometry; mat: THREE.Material }>>();
    root.updateMatrixWorld(true);

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        const clonedGeo = mesh.geometry.clone();
        clonedGeo.applyMatrix4(mesh.matrixWorld);
        const box = new THREE.Box3().setFromBufferAttribute(
          clonedGeo.attributes.position as THREE.BufferAttribute
        );
        const cx = (box.min.x + box.max.x) * 0.5;
        const cz = (box.min.z + box.max.z) * 0.5;
        const clusterKey = `${Math.round(cx)}_${Math.round(cz)}`;
        if (!clusters.has(clusterKey)) clusters.set(clusterKey, []);
        clusters.get(clusterKey)!.push({
          geo: clonedGeo,
          mat: Array.isArray(mesh.material) ? mesh.material[0] : mesh.material,
        });
      }
    });

    if (clusters.size === 0) return false;

    // Normalize each cluster around its own base center and scale appropriately
    clusters.forEach((parts) => {
      const clusterBox = new THREE.Box3();
      parts.forEach((p) => {
        const b = new THREE.Box3().setFromBufferAttribute(
          p.geo.attributes.position as THREE.BufferAttribute
        );
        clusterBox.union(b);
      });
      const cx = (clusterBox.min.x + clusterBox.max.x) * 0.5;
      const cz = (clusterBox.min.z + clusterBox.max.z) * 0.5;
      const spanY = Math.max(clusterBox.max.y - clusterBox.min.y, 0.01);
      const targetHeight = isMediumPack ? 11.2 : 7.6;
      const normScale = targetHeight / spanY;

      parts.forEach((p) => {
        p.geo.translate(-cx, -clusterBox.min.y, -cz);
        p.geo.scale(normScale, normScale, normScale);
      });
      customTreeVariants.push(parts);
    });

    // Rebuild mixed randomized forest across all accumulated uploaded tree variants
    if (customTreesGroup) {
      scene.remove(customTreesGroup);
      customTreesGroup.clear();
    } else {
      customTreesGroup = new THREE.Group();
      scene.add(customTreesGroup);
    }

    const totalVariants = customTreeVariants.length;
    const buckets: Array<typeof treePositions> = Array.from({ length: totalVariants }, () => []);
    treePositions.forEach((tp, idx) => {
      const mixIdx = Math.abs(Math.floor(Math.sin(idx * 41.2 + tp.x) * 997)) % totalVariants;
      buckets[mixIdx].push(tp);
    });

    customTreeVariants.forEach((variantParts, vIdx) => {
      const bucket = buckets[vIdx];
      if (bucket.length === 0) return;
      for (const part of variantParts) {
        const inst = new THREE.InstancedMesh(part.geo, part.mat, bucket.length);
        inst.castShadow = !isSoftwareGl;
        inst.receiveShadow = true;
        bucket.forEach((tp, idx) => {
          const ty = terrainHeightAt(tp.x, tp.z) - 0.15;
          _dummy.position.set(tp.x, ty, tp.z);
          _dummy.rotation.set(0, tp.rot, 0);
          _dummy.scale.set(tp.scale, tp.scale, tp.scale);
          _dummy.updateMatrix();
          inst.setMatrixAt(idx, _dummy.matrix);
        });
        inst.instanceMatrix.needsUpdate = true;
        inst.computeBoundingSphere();
        customTreesGroup!.add(inst);
      }
    });

    proceduralTreeGroup.visible = false;
    requestRender();
    return true;
  };

  const normalizeAndAttachModel = (root: THREE.Object3D) => {
    if (customModelGroup) {
      scene.remove(customModelGroup);
      disposeObjectTree(customModelGroup);
      customModelGroup = null;
    }

    const wrapper = new THREE.Group();
    wrapper.add(root);

    root.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.castShadow = !isSoftwareGl;
        mesh.receiveShadow = true;
      }
    });

    const box = new THREE.Box3().setFromObject(root);
    const size = new THREE.Vector3();
    const center = new THREE.Vector3();
    box.getSize(size);
    box.getCenter(center);

    const maxSpan = Math.max(size.x, size.y, size.z, 0.001);
    const scaleFactor = 16.5 / maxSpan;
    root.scale.multiplyScalar(scaleFactor);

    box.setFromObject(root);
    box.getCenter(center);
    root.position.x += 0.4 - center.x;
    root.position.z += 0.2 - center.z;
    root.position.y += 0.08 - box.min.y;

    customModelGroup = wrapper;
    villa.visible = false;
    scene.add(wrapper);
    requestRender();
  };

  const clearCustomModel = () => {
    if (customModelGroup) {
      scene.remove(customModelGroup);
      disposeObjectTree(customModelGroup);
      customModelGroup = null;
    }
    if (customTreesGroup) {
      scene.remove(customTreesGroup);
      disposeObjectTree(customTreesGroup);
      customTreesGroup = null;
    }
    customTreeVariants.length = 0;
    villa.visible = true;
    proceduralTreeGroup.visible = true;
    requestRender();
  };

  const loadModelFile = async (file: File) => {
    const lowerName = file.name.toLowerCase();
    const isTreeAsset =
      lowerName.includes('fir') ||
      lowerName.includes('tree') ||
      lowerName.includes('pine') ||
      lowerName.includes('sapling');

    const ext = lowerName.split('.').pop() || '';
    if (ext === 'glb' || ext === 'gltf') {
      const loader = new GLTFLoader();
      const buffer = await file.arrayBuffer();
      const gltf = await new Promise<{ scene: THREE.Group }>((resolve, reject) => {
        loader.parse(buffer, '', resolve, reject);
      });
      if (isTreeAsset) {
        attachCustomForestFromGLTF(gltf.scene, lowerName.includes('medium'));
      } else {
        normalizeAndAttachModel(gltf.scene);
      }
    } else if (ext === 'obj') {
      const loader = new OBJLoader();
      const text = await file.text();
      const obj = loader.parse(text);
      normalizeAndAttachModel(obj);
    } else {
      throw new Error('Please choose a .glb, .gltf, or .obj file.');
    }
  };

  return {
    setAzimuthDeg: (deg: number) => {
      targetAzimuthDeg = deg;
      requestRender();
    },
    setLighting: (preset: LightingPreset) => {
      currentLighting = preset;
      applySunAtmosphere(preset);
      requestRender();
    },
    loadModelFile,
    clearCustomModel,
    resetView: () => {
      camera.position.set(
        baseTarget.x + Math.sin(defaultAzimuthRad) * startRadius,
        5.4,
        baseTarget.z + Math.cos(defaultAzimuthRad) * startRadius
      );
      controls.target.copy(baseTarget);
      targetAzimuthDeg = 332;
      requestRender();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('start', onControlsStart);
      controls.removeEventListener('change', onControlsChange);
      controls.dispose();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      if (customModelGroup) {
        scene.remove(customModelGroup);
        disposeObjectTree(customModelGroup);
      }
      if (customTreesGroup) {
        scene.remove(customTreesGroup);
        disposeObjectTree(customTreesGroup);
      }
      customTreeVariants.length = 0;
      if (envRT) envRT.dispose();
      pmremGenerator.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
