import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(20261216);

// --- ESCENA, CÁMARA Y RENDERIZADOR ---
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const skyColor = new THREE.Color(0x7ec0ee);
const fogColor = new THREE.Color(0x9bd0f2);
scene.background = skyColor;
scene.fog = new THREE.FogExp2(0x9bd0f2, 0.013);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  180
);
const defaultCamPos = new THREE.Vector3(0, 3.1, 7.6);
const defaultTarget = new THREE.Vector3(0, 1.9, 0);
camera.position.copy(defaultCamPos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(defaultTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.panSpeed = 0.85;
controls.rotateSpeed = 0.8;
controls.zoomSpeed = 1.0;
controls.minDistance = 1.8;
controls.maxDistance = 26;
controls.maxPolarAngle = Math.PI * 0.51;
controls.update();

// --- ILUMINACIÓN ---
const hemiLight = new THREE.HemisphereLight(0xc8e8ff, 0x3b5e28, 1.15);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7dc, 2.5);
sunLight.position.set(11, 16, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 42;
const d = 8;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);

// --- NUBES SUAVES Y ESPONJOSAS ---
const skyGroup = new THREE.Group();
scene.add(skyGroup);

const clouds = [];
const puffGeo = new THREE.SphereGeometry(1.4, 24, 20);
const cloudMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.96,
  metalness: 0.0,
  transparent: true,
  opacity: 0.92,
});

const cloudCount = 14;
for (let i = 0; i < cloudCount; i++) {
  const cloud = new THREE.Group();
  const puffs = 7 + Math.floor(rng() * 5);

  for (let j = 0; j < puffs; j++) {
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    const spreadX = (j / puffs - 0.5) * 6.5;
    puff.position.set(
      spreadX + (rng() - 0.5) * 1.1,
      (rng() - 0.35) * 0.9,
      (rng() - 0.5) * 2.2
    );
    const baseScale = 0.95 + rng() * 1.15;
    puff.scale.set(baseScale * 1.45, baseScale * 0.85, baseScale * 1.2);
    cloud.add(puff);
  }

  const angle = (i / cloudCount) * Math.PI * 2 + rng() * 0.25;
  const radius = 36 + rng() * 18;
  cloud.position.set(
    Math.cos(angle) * radius,
    14.5 + rng() * 6.5,
    Math.sin(angle) * radius
  );
  cloud.lookAt(0, cloud.position.y, 0);
  cloud.userData = { speed: 0.18 + rng() * 0.25, radius, angle };
  skyGroup.add(cloud);
  clouds.push(cloud);
}

// --- ESTRELLAS (MODO NOCHE) ---
const starCount = 900;
const starPositions = new Float32Array(starCount * 3);
for (let i = 0; i < starCount; i++) {
  const theta = rng() * Math.PI * 2;
  const phi = rng() * Math.PI * 0.42;
  const r = 75;
  starPositions[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = r * Math.cos(phi) + 4;
  starPositions[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
}
const starGeo = new THREE.BufferGeometry();
starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starMat = new THREE.PointsMaterial({
  color: 0xffffff,
  size: 0.45,
  transparent: true,
  opacity: 0.0,
});
const stars = new THREE.Points(starGeo, starMat);
scene.add(stars);

// --- PRADO Y PASTO FINO ---
const groundGeo = new THREE.PlaneGeometry(70, 70, 72, 72);
const posAttr = groundGeo.attributes.position;
function getTerrainHeight(x, z) {
  return Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.4 + Math.sin(x * 0.025) * 0.65;
}
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const y = posAttr.getY(i);
  posAttr.setZ(i, getTerrainHeight(x, -y));
}
groundGeo.computeVertexNormals();

const groundMat = new THREE.MeshStandardMaterial({
  color: 0x336922,
  roughness: 0.92,
  metalness: 0.03,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Pasto fino
const grassCount = 9500;
const grassBladeGeo = new THREE.ConeGeometry(0.015, 0.34, 3);
grassBladeGeo.translate(0, 0.17, 0);
const grassMat = new THREE.MeshStandardMaterial({
  roughness: 0.78,
  metalness: 0.01,
});
const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
grassInst.receiveShadow = true;

const dummy = new THREE.Object3D();
const c = new THREE.Color();

for (let i = 0; i < grassCount; i++) {
  const r = 0.65 + Math.pow(rng(), 0.75) * 16.5;
  const theta = rng() * Math.PI * 2;
  const gx = Math.cos(theta) * r;
  const gz = Math.sin(theta) * r;
  const gy = getTerrainHeight(gx, gz);

  dummy.position.set(gx, gy - 0.02, gz);
  dummy.rotation.set(
    (rng() - 0.5) * 0.28,
    rng() * Math.PI,
    (rng() - 0.5) * 0.28
  );
  const s = 0.65 + rng() * 0.95;
  dummy.scale.set(s * 0.85, s * (0.85 + rng() * 0.65), s * 0.85);
  dummy.updateMatrix();
  grassInst.setMatrixAt(i, dummy.matrix);

  c.setHSL(0.245 + (rng() - 0.5) * 0.045, 0.62 + rng() * 0.2, 0.3 + rng() * 0.18);
  grassInst.setColorAt(i, c);
}
grassInst.instanceMatrix.needsUpdate = true;
if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
scene.add(grassInst);

// Flores silvestres
const flowerCount = 240;
const wildFlowerGeo = new THREE.SphereGeometry(0.032, 8, 8);
const wildFlowerMat = new THREE.MeshStandardMaterial({ roughness: 0.55 });
const wildFlowerInst = new THREE.InstancedMesh(wildFlowerGeo, wildFlowerMat, flowerCount);

for (let i = 0; i < flowerCount; i++) {
  const r = 1.3 + rng() * 14.5;
  const theta = rng() * Math.PI * 2;
  const fx = Math.cos(theta) * r;
  const fz = Math.sin(theta) * r;
  const fy = getTerrainHeight(fx, fz) + 0.18 + rng() * 0.14;

  dummy.position.set(fx, fy, fz);
  dummy.rotation.set(0, rng() * Math.PI, 0);
  dummy.scale.setScalar(0.7 + rng() * 0.65);
  dummy.updateMatrix();
  wildFlowerInst.setMatrixAt(i, dummy.matrix);

  const pick = rng();
  if (pick < 0.45) c.setHex(0xfffdf7);
  else if (pick < 0.78) c.setHex(0xffd43b);
  else c.setHex(0xe5c1ff);
  wildFlowerInst.setColorAt(i, c);
}
wildFlowerInst.instanceMatrix.needsUpdate = true;
if (wildFlowerInst.instanceColor) wildFlowerInst.instanceColor.needsUpdate = true;
scene.add(wildFlowerInst);

// --- POLEN DORADO FLOTANTE ---
const pollenCount = 260;
const pollenPositions = new Float32Array(pollenCount * 3);
const pollenSeeds = [];

for (let i = 0; i < pollenCount; i++) {
  const px = (rng() - 0.5) * 9.5;
  const py = 0.6 + rng() * 4.5;
  const pz = (rng() - 0.5) * 9.5;
  pollenPositions[i * 3] = px;
  pollenPositions[i * 3 + 1] = py;
  pollenPositions[i * 3 + 2] = pz;
  pollenSeeds.push({
    baseX: px,
    baseY: py,
    baseZ: pz,
    phase: rng() * Math.PI * 2,
    speed: 0.5 + rng() * 0.9,
    drift: 0.18 + rng() * 0.35,
  });
}

const pollenGeo = new THREE.BufferGeometry();
pollenGeo.setAttribute('position', new THREE.BufferAttribute(pollenPositions, 3));
const pollenMat = new THREE.PointsMaterial({
  color: 0xffe066,
  size: 0.085,
  transparent: true,
  opacity: 0.85,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const pollenPoints = new THREE.Points(pollenGeo, pollenMat);
scene.add(pollenPoints);

// --- CONSTRUCCIÓN DEL GIRASOL ---
const sunflowerRoot = new THREE.Group();
sunflowerRoot.position.set(0, 0, 0);
scene.add(sunflowerRoot);

// 1. Tallo curvo orgánico
const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.08, 0.9, 0.04),
  new THREE.Vector3(-0.06, 1.8, -0.03),
  new THREE.Vector3(0.04, 2.7, 0.02),
]);
const stemGeo = new THREE.TubeGeometry(stemCurve, 48, 0.115, 20, false);
const stemPos = stemGeo.attributes.position;
const tempV = new THREE.Vector3();
for (let i = 0; i < stemPos.count; i++) {
  tempV.fromBufferAttribute(stemPos, i);
  const t = THREE.MathUtils.clamp(tempV.y / 2.7, 0, 1);
  const center = stemCurve.getPointAt(t);
  const scale = THREE.MathUtils.lerp(1.15, 0.75, t);
  tempV.sub(center).multiplyScalar(scale).add(center);
  stemPos.setXYZ(i, tempV.x, tempV.y, tempV.z);
}
stemGeo.computeVertexNormals();

const stemMat = new THREE.MeshStandardMaterial({
  color: 0x3d781f,
  roughness: 0.65,
  metalness: 0.02,
});
const stemMesh = new THREE.Mesh(stemGeo, stemMat);
stemMesh.castShadow = true;
stemMesh.receiveShadow = true;
sunflowerRoot.add(stemMesh);

// 2. Hojas con curvatura natural
function createLeafGeometry(length = 1.4, maxWidth = 0.75) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(maxWidth * 0.65, length * 0.22, maxWidth * 0.85, length * 0.65, 0, length);
  shape.bezierCurveTo(-maxWidth * 0.85, length * 0.65, -maxWidth * 0.65, length * 0.22, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 24);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp(y / length, 0, 1);
    const nx = x / (maxWidth || 1);

    const droop = -Math.pow(ny, 1.75) * 0.4;
    const midrib = Math.abs(nx) * 0.045 * Math.sin(ny * Math.PI);
    const ripple = Math.sin(ny * Math.PI * 5) * 0.01 * Math.abs(nx);
    pos.setZ(i, droop + midrib + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createLeafGeometry(1.42, 0.76);
const leafMat = new THREE.MeshStandardMaterial({
  color: 0x326919,
  roughness: 0.58,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

const leafConfigs = [
  { y: 0.68, angle: 0.5, scale: 1.02, pitch: 0.56 },
  { y: 1.15, angle: 2.8, scale: 0.96, pitch: 0.62 },
  { y: 1.62, angle: 5.1, scale: 0.85, pitch: 0.68 },
  { y: 2.12, angle: 1.6, scale: 0.72, pitch: 0.74 },
];

leafConfigs.forEach((cfg) => {
  const pivot = new THREE.Group();
  pivot.position.set(0, cfg.y, 0);
  pivot.rotation.y = cfg.angle;

  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.rotation.x = Math.PI / 2 - cfg.pitch;
  leaf.scale.setScalar(cfg.scale);
  leaf.castShadow = true;
  leaf.receiveShadow = true;

  pivot.add(leaf);
  sunflowerRoot.add(pivot);
});

// 3. Cabeza floral
const flowerHead = new THREE.Group();
const topPoint = stemCurve.getPointAt(1);
flowerHead.position.copy(topPoint);
flowerHead.rotation.x = 0.22;
sunflowerRoot.add(flowerHead);

const receptacleGeo = new THREE.SphereGeometry(0.98, 36, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
receptacleGeo.scale(1, 0.32, 1);
const receptacleMat = new THREE.MeshStandardMaterial({
  color: 0x356618,
  roughness: 0.75,
});
const receptacle = new THREE.Mesh(receptacleGeo, receptacleMat);
receptacle.position.y = -0.025;
receptacle.castShadow = true;
receptacle.receiveShadow = true;
flowerHead.add(receptacle);

const bractGeo = createLeafGeometry(0.34, 0.17);
const bractMat = new THREE.MeshStandardMaterial({
  color: 0x386b1a,
  roughness: 0.72,
  side: THREE.DoubleSide,
});
const bractCount = 32;
for (let i = 0; i < bractCount; i++) {
  const a = (i / bractCount) * Math.PI * 2;
  const bractPivot = new THREE.Group();
  bractPivot.rotation.y = a;

  const bract = new THREE.Mesh(bractGeo, bractMat);
  bract.position.set(0, -0.06, 0.88);
  bract.rotation.x = Math.PI * 0.68 + (rng() - 0.5) * 0.12;
  bract.scale.setScalar(0.8 + rng() * 0.2);

  bractPivot.add(bract);
  flowerHead.add(bractPivot);
}

// 4. Semillas en espiral de Fermat
const seedCount = 720;
const seedGeo = new THREE.CylinderGeometry(0.022, 0.014, 0.075, 10);
const seedMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.04 });
const seedInstanced = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
seedInstanced.castShadow = true;
seedInstanced.receiveShadow = true;

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const diskRadius = 0.92;

for (let i = 0; i < seedCount; i++) {
  const t = i / (seedCount - 1);
  const r = Math.sqrt(t) * diskRadius;
  const theta = i * goldenAngle;

  const x = Math.cos(theta) * r;
  const z = Math.sin(theta) * r;
  const y = 0.035 + Math.cos(t * Math.PI * 0.45) * 0.085;

  dummy.position.set(x, y, z);
  const outwardTilt = t * 0.36;
  dummy.rotation.set(0, -theta, 0);
  dummy.rotateX(outwardTilt);
  const s = THREE.MathUtils.lerp(0.72, 1.12, t) * (0.9 + rng() * 0.18);
  dummy.scale.set(s, 0.78 + t * 0.45, s);
  dummy.updateMatrix();
  seedInstanced.setMatrixAt(i, dummy.matrix);

  if (t < 0.8) {
    c.setHSL(0.072, 0.68, THREE.MathUtils.lerp(0.11, 0.22, t / 0.8));
  } else {
    c.setHSL(0.115, 0.92, THREE.MathUtils.lerp(0.34, 0.55, (t - 0.8) / 0.2));
  }
  seedInstanced.setColorAt(i, c);
}
seedInstanced.instanceMatrix.needsUpdate = true;
if (seedInstanced.instanceColor) seedInstanced.instanceColor.needsUpdate = true;
flowerHead.add(seedInstanced);

// 5. Pétalos dorados alrededor de la cabeza floral
const petalGeo = createLeafGeometry(0.95, 0.24);
const petalMat = new THREE.MeshStandardMaterial({
  color: 0xffd43b,
  roughness: 0.48,
  metalness: 0.02,
  side: THREE.DoubleSide,
});
const petalCount = 44;
for (let i = 0; i < petalCount; i++) {
  const a = (i / petalCount) * Math.PI * 2;
  const pivot = new THREE.Group();
  pivot.rotation.y = a;

  const petal = new THREE.Mesh(petalGeo, petalMat);
  petal.position.set(0, 0.02, 0.88);
  petal.rotation.x = Math.PI * 0.42 + (rng() - 0.5) * 0.08;
  const s = 0.9 + rng() * 0.22;
  petal.scale.setScalar(s);
  petal.castShadow = true;
  petal.receiveShadow = true;

  pivot.add(petal);
  flowerHead.add(pivot);
}

// --- CONTROLES DEL MENÚ (TRES PUNTITOS) ---
const menuToggle = document.getElementById('menu-toggle');
const menuClose = document.getElementById('menu-close');
const settingsHud = document.getElementById('settings-hud');

const timeOfDaySelect = document.getElementById('time-of-day');
const toggleMusicBtn = document.getElementById('toggle-music');
const musicVolumeInput = document.getElementById('music-volume');
const musicStatus = document.getElementById('music-status');
const bgMusic = document.getElementById('bg-music');

const spinSpeedInput = document.getElementById('spin-speed');
const spinSpeedVal = document.getElementById('spin-speed-val');
const swayAmountInput = document.getElementById('sway-amount');
const swayVal = document.getElementById('sway-val');
const headTiltInput = document.getElementById('head-tilt');
const tiltVal = document.getElementById('tilt-val');

const toggleSpinBtn = document.getElementById('toggle-spin');
const resetCameraBtn = document.getElementById('reset-camera');

const state = {
  spinSpeed: parseFloat(spinSpeedInput.value),
  swayAmount: parseFloat(swayAmountInput.value),
  headTilt: parseFloat(headTiltInput.value),
  isSpinning: true,
};

function setMenuOpen(open) {
  settingsHud.classList.toggle('hidden', !open);
}

menuToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  const willOpen = settingsHud.classList.contains('hidden');
  setMenuOpen(willOpen);
});

menuClose.addEventListener('click', () => setMenuOpen(false));

document.addEventListener('click', (e) => {
  if (!settingsHud.classList.contains('hidden') && !settingsHud.contains(e.target) && !menuToggle.contains(e.target)) {
    setMenuOpen(false);
  }
});

// Momento del día
const dayPresets = {
  day: {
    sky: 0x7ec0ee,
    fog: 0x9bd0f2,
    hemiSky: 0xc8e8ff,
    hemiGround: 0x3b5e28,
    hemiIntensity: 1.15,
    sunColor: 0xfff7dc,
    sunIntensity: 2.5,
    sunPos: [11, 16, 10],
    cloudColor: 0xffffff,
    cloudOpacity: 0.92,
    starOpacity: 0.0,
    exposure: 1.05,
  },
  sunset: {
    sky: 0xf48c5b,
    fog: 0xf7a974,
    hemiSky: 0xffb88c,
    hemiGround: 0x3a3b1e,
    hemiIntensity: 0.95,
    sunColor: 0xff9e44,
    sunIntensity: 2.8,
    sunPos: [-14, 6.5, 9],
    cloudColor: 0xffc7a3,
    cloudOpacity: 0.9,
    starOpacity: 0.15,
    exposure: 1.08,
  },
  night: {
    sky: 0x0b1326,
    fog: 0x111d38,
    hemiSky: 0x3a568c,
    hemiGround: 0x142416,
    hemiIntensity: 0.55,
    sunColor: 0x9bb8ff,
    sunIntensity: 0.85,
    sunPos: [10, 14, -10],
    cloudColor: 0x2c3e66,
    cloudOpacity: 0.65,
    starOpacity: 0.95,
    exposure: 0.95,
  },
};

function applyTimeOfDay(mode) {
  const p = dayPresets[mode] || dayPresets.day;
  skyColor.setHex(p.sky);
  fogColor.setHex(p.fog);
  scene.background = skyColor;
  if (scene.fog) scene.fog.color.copy(fogColor);

  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;

  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(p.sunPos[0], p.sunPos[1], p.sunPos[2]);

  cloudMat.color.setHex(p.cloudColor);
  cloudMat.opacity = p.cloudOpacity;
  starMat.opacity = p.starOpacity;
  renderer.toneMappingExposure = p.exposure;
}

timeOfDaySelect.addEventListener('change', () => {
  applyTimeOfDay(timeOfDaySelect.value);
});
applyTimeOfDay(timeOfDaySelect.value);

// Música opcional (la-medalla.mp3)
if (bgMusic && toggleMusicBtn && musicVolumeInput) {
  bgMusic.volume = parseFloat(musicVolumeInput.value);

  musicVolumeInput.addEventListener('input', () => {
    bgMusic.volume = parseFloat(musicVolumeInput.value);
  });

  toggleMusicBtn.addEventListener('click', async () => {
    if (bgMusic.paused) {
      try {
        await bgMusic.play();
        toggleMusicBtn.textContent = 'Pausar';
        if (musicStatus) musicStatus.textContent = 'Reproduciendo La Medalla...';
      } catch {
        if (musicStatus) {
          musicStatus.innerHTML = 'No se pudo reproducir <code>la-medalla.mp3</code>. Verifica que exista en la raíz del repo.';
        }
      }
    } else {
      bgMusic.pause();
      toggleMusicBtn.textContent = 'Reproducir';
      if (musicStatus) musicStatus.textContent = 'Pausada.';
    }
  });
}

// Sliders y botones de acción
spinSpeedInput.addEventListener('input', () => {
  state.spinSpeed = parseFloat(spinSpeedInput.value);
  spinSpeedVal.textContent = state.spinSpeed.toFixed(1);
});

swayAmountInput.addEventListener('input', () => {
  state.swayAmount = parseFloat(swayAmountInput.value);
  swayVal.textContent = state.swayAmount.toFixed(2);
});

headTiltInput.addEventListener('input', () => {
  state.headTilt = parseFloat(headTiltInput.value);
  tiltVal.textContent = state.headTilt.toFixed(2);
});

toggleSpinBtn.addEventListener('click', () => {
  state.isSpinning = !state.isSpinning;
  toggleSpinBtn.textContent = state.isSpinning ? 'Pausar giro' : 'Reanudar giro';
});

resetCameraBtn.addEventListener('click', () => {
  camera.position.copy(defaultCamPos);
  controls.target.copy(defaultTarget);
  controls.update();
});

// --- BUCLE DE ANIMACIÓN ---
let elapsed = 0;
let lastTime = performance.now();

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  // Rotación y oscilación del girasol
  if (state.isSpinning) {
    sunflowerRoot.rotation.y += state.spinSpeed * dt;
  }

  const swayX = Math.sin(elapsed * 1.6) * state.swayAmount * 0.45;
  const swayZ = Math.cos(elapsed * 1.25) * state.swayAmount * 0.45;
  sunflowerRoot.rotation.x = swayX;
  sunflowerRoot.rotation.z = sway
