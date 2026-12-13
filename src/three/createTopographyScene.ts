import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { detectSoftwareWebGL } from './webglUtils';

export type MapCameraPreset = 'overview' | 'slope' | 'road';

export interface TopographyController {
  setPreset: (preset: MapCameraPreset) => void;
  dispose: () => void;
}

const PRESETS: Record<MapCameraPreset, { pos: [number, number, number]; target: [number, number, number] }> = {
  overview: { pos: [14, 13, 16], target: [0, 1.2, 0] },
  slope: { pos: [3.5, 5.2, 11.5], target: [0, 2.2, -1] },
  road: { pos: [-11, 8.5, 13], target: [-1.5, 0.8, 3.5] },
};

const _desiredPos = new THREE.Vector3();
const _desiredTarget = new THREE.Vector3();
const _dummy = new THREE.Object3D();

function ridgeElevation(x: number, z: number): number {
  const southSlope = -z * 0.22;
  const peak = Math.exp(-((x + 1.5) * (x + 1.5) + (z + 4.5) * (z + 4.5)) / 36) * 4.2;
  const undulation = Math.sin(x * 0.28) * Math.cos(z * 0.25) * 0.65;
  return southSlope + peak + undulation;
}

export function mountTopographyScene(
  container: HTMLElement,
  onError?: () => void
): TopographyController {
  const isSoftwareGl = detectSoftwareWebGL();
  const disposables: Array<{ dispose: () => void }> = [];

  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
  } catch {
    onError?.();
    return { setPreset: () => {}, dispose: () => {} };
  }

  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));

  const w = Math.max(container.clientWidth, 300);
  const h = Math.max(container.clientHeight, 240);
  renderer.setSize(w, h);
  renderer.domElement.style.display = 'block';
  renderer.domElement.style.width = '100%';
  renderer.domElement.style.height = '100%';
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#1c2b38');
  scene.fog = new THREE.FogExp2('#1c2b38', 0.025);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const env = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = env.texture;
  pmrem.dispose();
  disposables.push(env);

  const camera = new THREE.PerspectiveCamera(40, w / h, 0.2, 120);
  camera.position.set(...PRESETS.overview.pos);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(...PRESETS.overview.target);
  controls.enableDamping = !isSoftwareGl;
  controls.dampingFactor = 0.07;
  controls.maxPolarAngle = Math.PI * 0.46;
  controls.minDistance = 7;
  controls.maxDistance = 30;

  scene.add(new THREE.HemisphereLight('#9ec2de', '#1e2824', 1.2));
  const dirLight = new THREE.DirectionalLight('#ffd7ad', 1.9);
  dirLight.position.set(12, 18, 10);
  scene.add(dirLight);

  // Terrain mesh
  const terrainGeo = new THREE.PlaneGeometry(34, 34, 52, 52);
  terrainGeo.rotateX(-Math.PI / 2);
  const pos = terrainGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    pos.setY(i, ridgeElevation(pos.getX(i), pos.getZ(i)));
  }
  terrainGeo.computeVertexNormals();
  const terrainMat = new THREE.MeshStandardMaterial({
    color: '#2a3d35',
    roughness: 0.9,
    metalness: 0.04,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  scene.add(terrainMesh);
  disposables.push(terrainGeo, terrainMat);

  // Architectural contour grid overlay
  const wireMat = new THREE.MeshBasicMaterial({
    color: '#7ab0d4',
    wireframe: true,
    transparent: true,
    opacity: 0.14,
  });
  const wireMesh = new THREE.Mesh(terrainGeo, wireMat);
  wireMesh.position.y = 0.03;
  scene.add(wireMesh);
  disposables.push(wireMat);

  // Sealed winter-cleared access road winding from lower valley up to the gate
  const roadPoints: THREE.Vector3[] = [];
  const rawCoords: Array<[number, number]> = [
    [-11, 12],
    [-6.5, 9],
    [-2.5, 7],
    [1.8, 5.2],
    [1.2, 2.6],
    [0.2, 0.8],
  ];
  for (const [rx, rz] of rawCoords) {
    roadPoints.push(new THREE.Vector3(rx, ridgeElevation(rx, rz) + 0.09, rz));
  }
  const roadCurve = new THREE.CatmullRomCurve3(roadPoints);
  const roadGeo = new THREE.TubeGeometry(roadCurve, 44, 0.16, 6, false);
  const roadMat = new THREE.MeshStandardMaterial({
    color: '#f2f4f7',
    emissive: '#3e6888',
    emissiveIntensity: 0.45,
    roughness: 0.5,
  });
  const roadMesh = new THREE.Mesh(roadGeo, roadMat);
  scene.add(roadMesh);
  disposables.push(roadGeo, roadMat);

  // Miniature AERA House marker at (0, ridgeElevation(0,0), 0)
  const houseY = ridgeElevation(0, 0);
  const markerGroup = new THREE.Group();
  markerGroup.position.set(0, houseY, 0);
  const baseGeo = new THREE.BoxGeometry(1.6, 0.9, 1.1);
  const baseMat = new THREE.MeshStandardMaterial({ color: '#1b1d1f', roughness: 0.6 });
  const houseMesh = new THREE.Mesh(baseGeo, baseMat);
  houseMesh.position.y = 0.45;
  markerGroup.add(houseMesh);

  const glowGeo = new THREE.BoxGeometry(1.1, 0.55, 1.14);
  const glowMat = new THREE.MeshStandardMaterial({
    color: '#ffca7a',
    emissive: '#ffa640',
    emissiveIntensity: 1.5,
  });
  const glowMesh = new THREE.Mesh(glowGeo, glowMat);
  glowMesh.position.set(-0.2, 0.45, 0);
  markerGroup.add(glowMesh);

  // Beacon ring
  const ringGeo = new THREE.RingGeometry(1.3, 1.48, 32);
  ringGeo.rotateX(-Math.PI / 2);
  const ringMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    side: THREE.DoubleSide,
    transparent: true,
    opacity: 0.85,
  });
  const ringMesh = new THREE.Mesh(ringGeo, ringMat);
  ringMesh.position.y = 0.08;
  markerGroup.add(ringMesh);

  scene.add(markerGroup);
  disposables.push(baseGeo, baseMat, glowGeo, glowMat, ringGeo, ringMat);

  // Pine forest behind ridge (InstancedMesh)
  const pineGeo = new THREE.ConeGeometry(0.32, 1.35, 6);
  pineGeo.translate(0, 0.67, 0);
  const pineMat = new THREE.MeshStandardMaterial({ color: '#1b2e26', roughness: 0.9 });
  const pines = new THREE.InstancedMesh(pineGeo, pineMat, 48);
  let pIdx = 0;
  for (let i = 0; i < 65 && pIdx < 48; i++) {
    const px = Math.sin(i * 3.17) * 12;
    const pz = -1.5 - Math.abs(Math.cos(i * 1.93)) * 11;
    if (Math.hypot(px, pz) < 2.2) continue;
    _dummy.position.set(px, ridgeElevation(px, pz) - 0.05, pz);
    const sc = 0.75 + (i % 4) * 0.18;
    _dummy.scale.set(sc, sc, sc);
    _dummy.updateMatrix();
    pines.setMatrixAt(pIdx++, _dummy.matrix);
  }
  pines.count = pIdx;
  pines.instanceMatrix.needsUpdate = true;
  pines.computeBoundingSphere();
  scene.add(pines);
  disposables.push(pineGeo, pineMat);

  let activePreset: MapCameraPreset | null = null;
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
      if (state === gl.UNSIGNALED) frameId = window.setTimeout(poll, 5);
      else {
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
      let animating = false;

      if (activePreset) {
        const p = PRESETS[activePreset];
        _desiredPos.set(...p.pos);
        _desiredTarget.set(...p.target);
        const factor = 1 - Math.exp(-7 * delta);
        camera.position.lerp(_desiredPos, factor);
        controls.target.lerp(_desiredTarget, factor);
        if (camera.position.distanceTo(_desiredPos) < 0.05) {
          activePreset = null;
        } else {
          animating = true;
        }
      }

      const moved = controls.update();
      renderer.render(scene, camera);

      const done = () => {
        renderBusy = false;
        if (renderDirty || animating || moved) requestRender();
      };
      if (isSoftwareGl) afterDraw(done);
      else done();
    });
  }

  const onStart = () => {
    activePreset = null;
  };
  const onChange = () => requestRender();
  controls.addEventListener('start', onStart);
  controls.addEventListener('change', onChange);

  const ro = new ResizeObserver(() => {
    if (disposed) return;
    const nw = Math.max(container.clientWidth, 300);
    const nh = Math.max(container.clientHeight, 240);
    camera.aspect = nw / nh;
    camera.updateProjectionMatrix();
    renderer.setSize(nw, nh);
    requestRender();
  });
  ro.observe(container);

  requestRender();

  return {
    setPreset: (preset: MapCameraPreset) => {
      activePreset = preset;
      requestRender();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      ro.disconnect();
      controls.removeEventListener('start', onStart);
      controls.removeEventListener('change', onChange);
      controls.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    },
  };
}
