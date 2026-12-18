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

const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

const skyColor = new THREE.Color(0x7ec0ee);
const fogColor = new THREE.Color(0x9bd0f2);
scene.background = skyColor;
scene.fog = new THREE.FogExp2(0x9bd0f2, 0.011);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  220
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
controls.maxDistance = 30;
controls.maxPolarAngle = Math.PI * 0.51;
controls.update();

const hemiLight = new THREE.HemisphereLight(0xc8e8ff, 0x3b5e28, 1.15);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff7dc, 2.5);
sunLight.position.set(11, 16, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 48;
const d = 10;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);

// Estrellas (noche intensa, atardecer leves)
const starCount = 1600;
const starPositions = new Float32Array(starCount * 3);
const starPhases = new Float32Array(starCount);
for (let i = 0; i < starCount; i++) {
  const theta = rng() * Math.PI * 2;
  const phi = Math.acos(0.08 + rng() * 0.92);
  const radius = 85 + rng() * 35;
  starPositions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
  starPositions[i * 3 + 1] = radius * Math.cos(phi);
  starPositions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);
  starPhases[i] = rng() * Math.PI * 2;
}
const starsGeo = new THREE.BufferGeometry();
starsGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
const starsMat = new THREE.PointsMaterial({
  color: 0xf4f7ff,
  size: 0.72,
  transparent: true,
  opacity: 0,
  depthWrite: false,
  fog: false,
});
const stars = new THREE.Points(starsGeo, starsMat);
scene.add(stars);

// Nubes
const skyGroup = new THREE.Group();
scene.add(skyGroup);

const clouds = [];
const puffGeo = new THREE.SphereGeometry(1.4, 24, 20);
const cloudMat = new THREE.MeshStandardMaterial({
  color: 0xffffff,
  roughness: 0.96,
  metalness: 0.0,
  transparent: true,
  opacity: 0.88,
});

for (let i = 0; i < 14; i++) {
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

  const angle = (i / 14) * Math.PI * 2 + rng() * 0.25;
  const radius = 38 + rng() * 20;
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

// Prado y pasto ampliado
const groundGeo = new THREE.PlaneGeometry(110, 110, 96, 96);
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

const grassCount = 26000;
const grassBladeGeo = new THREE.ConeGeometry(0.017, 0.38, 3);
grassBladeGeo.translate(0, 0.19, 0);
const grassMat = new THREE.MeshStandardMaterial({
  roughness: 0.78,
  metalness: 0.01,
});
const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
grassInst.receiveShadow = true;

const dummy = new THREE.Object3D();
const c = new THREE.Color();

for (let i = 0; i < grassCount; i++) {
  const r = 0.55 + Math.pow(rng(), 0.85) * 33.5;
  const theta = rng() * Math.PI * 2;
  const gx = Math.cos(theta) * r;
  const gz = Math.sin(theta) * r;
  const gy = getTerrainHeight(gx, gz);

  dummy.position.set(gx, gy - 0.02, gz);
  dummy.rotation.set(
    (rng() - 0.5) * 0.3,
    rng() * Math.PI,
    (rng() - 0.5) * 0.3
  );
  const distFactor = THREE.MathUtils.lerp(0.95, 1.45, THREE.MathUtils.clamp(r / 34, 0, 1));
  const s = (0.65 + rng() * 0.95) * distFactor;
  dummy.scale.set(s * 0.85, s * (0.85 + rng() * 0.65), s * 0.85);
  dummy.updateMatrix();
  grassInst.setMatrixAt(i, dummy.matrix);

  c.setHSL(0.245 + (rng() - 0.5) * 0.05, 0.62 + rng() * 0.2, 0.28 + rng() * 0.19);
  grassInst.setColorAt(i, c);
}
grassInst.instanceMatrix.needsUpdate = true;
if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
scene.add(grassInst);

// Girasol
const sunflowerRoot = new THREE.Group();
scene.add(sunflowerRoot);

const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.08, 0.9, 0.04),
  new THREE.Vector3(-0.06, 1.8, -0.03),
  new THREE.Vector3(0.04, 2.7, 0.02),
]);
const stemGeo = new THREE.TubeGeometry(stemCurve, 48, 0.115, 20, false);
const stemMat = new THREE.MeshStandardMaterial({ color: 0x3d781f, roughness: 0.65 });
const stemMesh = new THREE.Mesh(stemGeo, stemMat);
stemMesh.castShadow = true;
stemMesh.receiveShadow = true;
sunflowerRoot.add(stemMesh);

function createLeafGeometry(length = 1.4, maxWidth = 0.75, droopAmount = 0.4) {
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
    const droop = -Math.pow(ny, 1.75) * droopAmount;
    const midrib = Math.abs(nx) * 0.045 * Math.sin(ny * Math.PI);
    pos.setZ(i, droop + midrib);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createLeafGeometry(1.42, 0.76, 0.4);
const leafMat = new THREE.MeshStandardMaterial({ color: 0x326919, roughness: 0.58, side: THREE.DoubleSide });
[
  { y: 0.68, angle: 0.5, scale: 1.02, pitch: 0.56 },
  { y: 1.15, angle: 2.8, scale: 0.96, pitch: 0.62 },
  { y: 1.62, angle: 5.1, scale: 0.85, pitch: 0.68 },
].forEach((cfg) => {
  const pivot = new THREE.Group();
  pivot.position.set(0, cfg.y, 0);
  pivot.rotation.y = cfg.angle;
  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.rotation.x = Math.PI / 2 - cfg.pitch;
  leaf.scale.setScalar(cfg.scale);
  leaf.castShadow = true;
  pivot.add(leaf);
  sunflowerRoot.add(pivot);
});

const flowerHead = new THREE.Group();
flowerHead.position.copy(stemCurve.getPointAt(1));
flowerHead.rotation.x = 0.22;
sunflowerRoot.add(flowerHead);

// Receptáculo / cáliz verde bajo el capítulo (evita el "plato" negro visto de lado)
const calyxGeo = new THREE.SphereGeometry(0.95, 32, 18, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48);
calyxGeo.scale(1.02, 0.34, 1.02);
const calyxMat = new THREE.MeshStandardMaterial({ color: 0x2f5e19, roughness: 0.72 });
const calyx = new THREE.Mesh(calyxGeo, calyxMat);
calyx.position.y = -0.02;
calyx.castShadow = true;
calyx.receiveShadow = true;
flowerHead.add(calyx);

// Textura procedural de semillas para el disco central
function createSeedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#2b170b';
  ctx.fillRect(0, 0, 512, 512);

  const seedRng = mulberry32(9911);
  for (let i = 0; i < 1800; i++) {
    const r = Math.sqrt(seedRng()) * 250;
    const a = seedRng() * Math.PI * 2;
    const x = 256 + Math.cos(a) * r;
    const y = 256 + Math.sin(a) * r;
    ctx.fillStyle = seedRng() > 0.45 ? '#4c2c16' : '#1b0d06';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.2, 2.1, a, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const seedTex = createSeedTexture();
const centerGeo = new THREE.CylinderGeometry(0.88, 0.92, 0.14, 40);
const centerMat = new THREE.MeshStandardMaterial({
  map: seedTex,
  bumpMap: seedTex,
  bumpScale: 0.04,
  roughness: 0.85,
});
const center = new THREE.Mesh(centerGeo, centerMat);
center.position.y = 0.03;
center.castShadow = true;
center.receiveShadow = true;
flowerHead.add(center);

// Semillas en espiral de Fibonacci (Phyllotaxis)
const seedCount = 460;
const seedGeo = new THREE.SphereGeometry(0.034, 8, 6);
seedGeo.scale(1.0, 0.65, 1.35);
const seedMat = new THREE.MeshStandardMaterial({ roughness: 0.72, metalness: 0.05 });
const seedInst = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
seedInst.castShadow = true;
seedInst.receiveShadow = true;

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const maxSeedRadius = 0.81;
for (let i = 0; i < seedCount; i++) {
  const t = i / seedCount;
  const radius = Math.sqrt(t) * maxSeedRadius;
  const angle = i * goldenAngle;
  const domeY = 0.095 + (1 - t * t) * 0.05;

  dummy.position.set(Math.cos(angle) * radius, domeY, Math.sin(angle) * radius);
  dummy.rotation.set(0.35 * t, -angle, 0);
  const s = 0.75 + (1 - t * 0.35) * 0.45;
  dummy.scale.setScalar(s);
  dummy.updateMatrix();
  seedInst.setMatrixAt(i, dummy.matrix);

  c.setHSL(0.07 + t * 0.03, 0.52, 0.16 + (1 - t) * 0.12);
  seedInst.setColorAt(i, c);
}
seedInst.instanceMatrix.needsUpdate = true;
if (seedInst.instanceColor) seedInst.instanceColor.needsUpdate = true;
flowerHead.add(seedInst);

// Pétalo redondeado y abombado (inspirado en referencia 3)
function createRoundedPetalGeometry(length = 1.0, maxWidth = 0.32, arch = 0.16) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(maxWidth * 0.85, length * 0.18, maxWidth * 1.05, length * 0.72, maxWidth * 0.48, length * 0.94);
  shape.quadraticCurveTo(0, length * 1.06, -maxWidth * 0.48, length * 0.94);
  shape.bezierCurveTo(-maxWidth * 1.05, length * 0.72, -maxWidth * 0.85, length * 0.18, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp(y / length, 0, 1);
const flowerHead = new THREE.Group();
flowerHead.position.copy(stemCurve.getPointAt(1));
flowerHead.rotation.x = 0.22;
sunflowerRoot.add(flowerHead);

// Receptáculo / cáliz verde bajo el capítulo
const calyxGeo = new THREE.SphereGeometry(0.94, 32, 16, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45);
calyxGeo.scale(1.0, 0.28, 1.0);
const calyxMat = new THREE.MeshStandardMaterial({ color: 0x264b16, roughness: 0.78 });
const calyx = new THREE.Mesh(calyxGeo, calyxMat);
calyx.position.y = -0.01;
calyx.castShadow = true;
calyx.receiveShadow = true;
flowerHead.add(calyx);

// Disco central oscuro con textura de semillas
function createSeedTexture() {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#1b1109';
  ctx.fillRect(0, 0, 512, 512);

  const seedRng = mulberry32(9911);
  for (let i = 0; i < 2000; i++) {
    const r = Math.sqrt(seedRng()) * 252;
    const a = seedRng() * Math.PI * 2;
    const x = 256 + Math.cos(a) * r;
    const y = 256 + Math.sin(a) * r;
    ctx.fillStyle = seedRng() > 0.5 ? '#352414' : '#110a05';
    ctx.beginPath();
    ctx.ellipse(x, y, 3.0, 2.0, a, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const seedTex = createSeedTexture();
const centerGeo = new THREE.CylinderGeometry(0.86, 0.9, 0.14, 40);
const centerMat = new THREE.MeshStandardMaterial({
  map: seedTex,
  bumpMap: seedTex,
  bumpScale: 0.05,
  roughness: 0.92,
});
const center = new THREE.Mesh(centerGeo, centerMat);
center.position.y = 0.03;
center.castShadow = true;
center.receiveShadow = true;
flowerHead.add(center);

// Semillas en espiral de Fibonacci (tonos oscuros como en la referencia 2)
const seedCount = 520;
const seedGeo = new THREE.SphereGeometry(0.032, 7, 5);
seedGeo.scale(1.0, 0.55, 1.3);
const seedMat = new THREE.MeshStandardMaterial({ roughness: 0.85, metalness: 0.02 });
const seedInst = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
seedInst.castShadow = true;
seedInst.receiveShadow = true;

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const maxSeedRadius = 0.8;
for (let i = 0; i < seedCount; i++) {
  const t = i / seedCount;
  const radius = Math.sqrt(t) * maxSeedRadius;
  const angle = i * goldenAngle;
  const domeY = 0.095 + (1 - t * t) * 0.035;

  dummy.position.set(Math.cos(angle) * radius, domeY, Math.sin(angle) * radius);
  dummy.rotation.set(0.25 * t, -angle, 0);
  const s = 0.72 + (1 - t * 0.3) * 0.38;
  dummy.scale.setScalar(s);
  dummy.updateMatrix();
  seedInst.setMatrixAt(i, dummy.matrix);

  // Café oliva/oscuro en el centro y un toque más claro en el borde
  const hue = 0.11 + t * 0.02;
  const sat = 0.35 + t * 0.25;
  const light = 0.11 + Math.pow(t, 2.2) * 0.16;
  c.setHSL(hue, sat, light);
  seedInst.setColorAt(i, c);
}
seedInst.instanceMatrix.needsUpdate = true;
if (seedInst.instanceColor) seedInst.instanceColor.needsUpdate = true;
flowerHead.add(seedInst);

// Pétalo lanceolado (punta definida, sin forma redonda de dona)
function createLancePetalGeometry(length = 1.05, maxWidth = 0.22, arch = 0.12) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(maxWidth * 0.95, length * 0.25, maxWidth * 0.72, length * 0.72, 0, length);
  shape.bezierCurveTo(-maxWidth * 0.72, length * 0.72, -maxWidth * 0.95, length * 0.25, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp(y / length, 0, 1);
    const nx = x / (maxWidth || 1);
    const cup = (1 - nx * nx) * 0.03 * Math.sin(ny * Math.PI);
    const lift = Math.pow(ny, 1.35) * arch;
    pos.setZ(i, lift + cup);
  }
  geo.computeVertexNormals();
  return geo;
}

function addPetalLayer({ count, length, width, arch, radius, y, tilt, colorHex, jitterAngle = 0, phaseOffset = 0 }) {
  const geo = createLancePetalGeometry(length, width, arch);
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.52,
    metalness: 0.01,
    side: THREE.DoubleSide,
  });
  const inst = new THREE.InstancedMesh(geo, mat, count);
  inst.castShadow = true;
  inst.receiveShadow = true;

  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + phaseOffset + (rng() - 0.5) * jitterAngle;
    const r = radius + (rng() - 0.5) * 0.02;

    dummy.position.set(Math.cos(angle) * r, y + (rng() - 0.5) * 0.012, Math.sin(angle) * r);
    dummy.rotation.set(0, -angle + Math.PI / 2, 0);
    dummy.rotateX(Math.PI * 0.5 - tilt + (rng() - 0.5) * 0.09);

    const sc = 0.88 + rng() * 0.26;
    dummy.scale.set(sc, sc, sc);
    dummy.updateMatrix();
    inst.setMatrixAt(i, dummy.matrix);

    c.setHex(colorHex);
    c.offsetHSL((rng() - 0.5) * 0.01, (rng() - 0.5) * 0.05, (rng() - 0.5) * 0.06);
    inst.setColorAt(i, c);
  }
  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  flowerHead.add(inst);
}

// 1) Corona interior verde oscuro (similar a la referencia 2)
addPetalLayer({
  count: 36,
  length: 0.26,
  width: 0.09,
  arch: 0.05,
  radius: 0.77,
  y: 0.08,
  tilt: 0.82,
  colorHex: 0x263b14,
  jitterAngle: 0.03,
});

// 2) Capa principal amarilla (unificada, sin anillo naranja)
addPetalLayer({
  count: 42,
  length: 1.08,
  width: 0.23,
  arch: 0.14,
  radius: 0.82,
  y: 0.05,
  tilt: 0.34,
  colorHex: 0xe6c84b,
  jitterAngle: 0.05,
  phaseOffset: 0,
});

// 3) Segunda capa amarilla ligeramente desfasada y más corta para volumen
addPetalLayer({
  count: 42,
  length: 0.92,
  width: 0.21,
  arch: 0.1,
  radius: 0.84,
  y: 0.025,
  tilt: 0.22,
  colorHex: 0xd9b93b,
  jitterAngle: 0.06,
  phaseOffset: Math.PI / 42,
});
       
// Menú y controles
const menuToggle = document.getElementById('menu-toggle');
const menuClose = document.getElementById('menu-close');
const settingsHud = document.getElementById('settings-hud');
const spinSpeedInput = document.getElementById('spin-speed');
const spinSpeedVal = document.getElementById('spin-speed-val');
const swayAmountInput = document.getElementById('sway-amount');
const swayVal = document.getElementById('sway-val');
const timeOfDaySelect = document.getElementById('time-of-day');

menuToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  settingsHud.classList.toggle('hidden');
});

menuClose.addEventListener('click', () => settingsHud.classList.add('hidden'));

document.addEventListener('click', (e) => {
  if (!settingsHud.classList.contains('hidden') && !settingsHud.contains(e.target) && !menuToggle.contains(e.target)) {
    settingsHud.classList.add('hidden');
  }
});

let rotSpeed = parseFloat(spinSpeedInput.value);
let oscSpeed = parseFloat(swayAmountInput.value);

spinSpeedInput.addEventListener('input', () => {
  rotSpeed = parseFloat(spinSpeedInput.value);
  spinSpeedVal.textContent = rotSpeed.toFixed(1);
});

swayAmountInput.addEventListener('input', () => {
  oscSpeed = parseFloat(swayAmountInput.value);
  swayVal.textContent = oscSpeed.toFixed(1);
});

const dayPresets = {
  day:    { sky: 0x7ec0ee, fog: 0x9bd0f2, sun: 0xfff7dc, sunInt: 2.5,  hemi: 1.15, cloud: 0xffffff, stars: 0.0  },
  sunset: { sky: 0xf48c5b, fog: 0xf7a974, sun: 0xff9e44, sunInt: 2.8,  hemi: 0.95, cloud: 0xffc7a3, stars: 0.28 },
  night:  { sky: 0x0b1326, fog: 0x111d38, sun: 0x9bb8ff, sunInt: 0.85, hemi: 0.55, cloud: 0x2c3e66, stars: 0.95 },
};

let targetStarOpacity = 0;

function applyTimeOfDay(mode) {
  const p = dayPresets[mode] || dayPresets.day;
  skyColor.setHex(p.sky);
  fogColor.setHex(p.fog);
  scene.background = skyColor;
  if (scene.fog) scene.fog.color.copy(fogColor);
  sunLight.color.setHex(p.sun);
  sunLight.intensity = p.sunInt;
  hemiLight.intensity = p.hemi;
  cloudMat.color.setHex(p.cloud);
  targetStarOpacity = p.stars;
}

timeOfDaySelect.addEventListener('change', () => applyTimeOfDay(timeOfDaySelect.value));
applyTimeOfDay(timeOfDaySelect.value);

let elapsed = 0;
let lastTime = performance.now();

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  elapsed += dt;

  sunflowerRoot.rotation.y += rotSpeed * dt;
  sunflowerRoot.rotation.z = Math.sin(elapsed * oscSpeed * 1.6) * 0.1;

  const currentOpacity = THREE.MathUtils.lerp(starsMat.opacity, targetStarOpacity, Math.min(dt * 3, 1));
  const twinkle = 0.85 + 0.15 * Math.sin(elapsed * 2.4);
  starsMat.opacity = currentOpacity * twinkle;
  stars.rotation.y = elapsed * 0.008;

  for (let i = 0; i < clouds.length; i++) {
    const cl = clouds[i];
    cl.userData.angle += cl.userData.speed * 0.015 * dt;
    cl.position.x = Math.cos(cl.userData.angle) * cl.userData.radius;
    cl.position.z = Math.sin(cl.userData.angle) * cl.userData.radius;
    cl.lookAt(0, cl.position.y, 0);
  }

  controls.update();
  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

requestAnimationFrame(animate);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
});
    
