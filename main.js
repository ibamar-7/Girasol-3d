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

// Escena, cámara y renderizador
const container = document.getElementById('canvas-container');
const scene = new THREE.Scene();

// Niebla suave y cielo
scene.background = new THREE.Color(0x7ec0ee);
scene.fog = new THREE.FogExp2(0x94c9ef, 0.015);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  150
);
const defaultCamPos = new THREE.Vector3(0, 3.2, 7.8);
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
controls.maxDistance = 25;
controls.maxPolarAngle = Math.PI * 0.52; // Evitar pasar por debajo del suelo
controls.update();

// Iluminación natural de campo abierto
const hemiLight = new THREE.HemisphereLight(0xbfe3ff, 0x3d5c2b, 1.1);
hemiLight.position.set(0, 20, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff8e0, 2.6);
sunLight.position.set(12, 16, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 40;
const d = 8;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0004;
scene.add(sunLight);

const ambientLight = new THREE.AmbientLight(0x405530, 0.4);
scene.add(ambientLight);

// --- CIELO Y NUBES ---
const skyGroup = new THREE.Group();
scene.add(skyGroup);

// Domo o nubes procedurales
const cloudCount = 16;
const clouds = [];
const cloudGeo = new THREE.DodecahedronGeometry(1.6, 1);
const cloudMat = new THREE.MeshLambertMaterial({
  color: 0xffffff,
  transparent: true,
  opacity: 0.88,
});

for (let i = 0; i < cloudCount; i++) {
  const cloud = new THREE.Group();
  const clusters = 5 + Math.floor(rng() * 4);
  for (let j = 0; j < clusters; j++) {
    const p = new THREE.Mesh(cloudGeo, cloudMat);
    p.position.set(
      (rng() - 0.5) * 3.5,
      (rng() - 0.5) * 1.5,
      (rng() - 0.5) * 2.5
    );
    const s = 1.2 + rng() * 2.2;
    p.scale.set(s * 1.8, s, s * 1.3);
    cloud.add(p);
  }
  const angle = (i / cloudCount) * Math.PI * 2 + rng() * 0.3;
  const radius = 32 + rng() * 15;
  cloud.position.set(
    Math.cos(angle) * radius,
    14 + rng() * 8,
    Math.sin(angle) * radius
  );
  cloud.userData = { speed: 0.2 + rng() * 0.35, radius, angle };
  skyGroup.add(cloud);
  clouds.push(cloud);
}

// --- PRADO Y PASTO ---
// Terreno verde ondulado
const groundGeo = new THREE.PlaneGeometry(60, 60, 64, 64);
const posAttr = groundGeo.attributes.position;
for (let i = 0; i < posAttr.count; i++) {
  const x = posAttr.getX(i);
  const y = posAttr.getY(i);
  // Pequeñas colinas
  const z = Math.sin(x * 0.1) * Math.cos(y * 0.1) * 0.45 + Math.sin(x * 0.03) * 0.8;
  posAttr.setZ(i, z);
}
groundGeo.computeVertexNormals();

const groundMat = new THREE.MeshStandardMaterial({
  color: 0x2e5c20,
  roughness: 0.9,
  metalness: 0.05,
  flatShading: false,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Pasto y flores silvestres (InstancedMesh)
const grassCount = 4500;
const grassBladeGeo = new THREE.ConeGeometry(0.04, 0.42, 3);
grassBladeGeo.translate(0, 0.21, 0);
const grassMat = new THREE.MeshStandardMaterial({
  color: 0x3d7a28,
  roughness: 0.8,
});
const grassInst = new THREE.InstancedMesh(grassBladeGeo, grassMat, grassCount);
grassInst.castShadow = true;
grassInst.receiveShadow = true;

const dummy = new THREE.Object3D();
const c = new THREE.Color();

for (let i = 0; i < grassCount; i++) {
  const r = 1.0 + rng() * 16;
  const theta = rng() * Math.PI * 2;
  const gx = Math.cos(theta) * r;
  const gz = Math.sin(theta) * r;
  const gy = Math.sin(gx * 0.1) * Math.cos(gz * 0.1) * 0.45 + Math.sin(gx * 0.03) * 0.8;

  dummy.position.set(gx, gy - 0.03, gz);
  dummy.rotation.set(
    (rng() - 0.5) * 0.25,
    rng() * Math.PI,
    (rng() - 0.5) * 0.25
  );
  const s = 0.6 + rng() * 1.1;
  dummy.scale.set(s, s * (1.2 + rng() * 0.6), s);
  dummy.updateMatrix();
  grassInst.setMatrixAt(i, dummy.matrix);

  // Variación de verdes
  c.setHSL(0.24 + (rng() - 0.5) * 0.05, 0.65 + rng() * 0.2, 0.28 + rng() * 0.18);
  grassInst.setColorAt(i, c);
}
grassInst.instanceMatrix.needsUpdate = true;
if (grassInst.instanceColor) grassInst.instanceColor.needsUpdate = true;
scene.add(grassInst);

// Flores silvestres dispersas en el prado
const flowerCount = 220;
const wildFlowerGeo = new THREE.ConeGeometry(0.05, 0.35, 4);
wildFlowerGeo.translate(0, 0.175, 0);
const wildFlowerMat = new THREE.MeshStandardMaterial({ roughness: 0.6 });
const wildFlowerInst = new THREE.InstancedMesh(wildFlowerGeo, wildFlowerMat, flowerCount);
wildFlowerInst.castShadow = true;

for (let i = 0; i < flowerCount; i++) {
  const r = 1.5 + rng() * 14;
  const theta = rng() * Math.PI * 2;
  const fx = Math.cos(theta) * r;
  const fz = Math.sin(theta) * r;
  const fy = Math.sin(fx * 0.1) * Math.cos(fz * 0.1) * 0.45 + Math.sin(fx * 0.03) * 0.8;

  dummy.position.set(fx, fy - 0.02, fz);
  dummy.rotation.set((rng() - 0.5) * 0.15, rng() * Math.PI, (rng() - 0.5) * 0.15);
  dummy.scale.setScalar(0.7 + rng() * 0.6);
  dummy.updateMatrix();
  wildFlowerInst.setMatrixAt(i, dummy.matrix);

  // Blanco, amarillo, lila
  const type = rng();
  if (type < 0.45) c.setHex(0xffffff);
  else if (type < 0.75) c.setHex(0xffd700);
  else c.setHex(0xd8b4f8);
  wildFlowerInst.setColorAt(i, c);
}
wildFlowerInst.instanceMatrix.needsUpdate = true;
if (wildFlowerInst.instanceColor) wildFlowerInst.instanceColor.needsUpdate = true;
scene.add(wildFlowerInst);

// --- CONSTRUCCIÓN DEL GIRASOL ---
const sunflowerRoot = new THREE.Group();
// Nace directamente de la tierra del prado
sunflowerRoot.position.set(0, 0, 0);
scene.add(sunflowerRoot);

// 1. Tallo curvo orgánico
const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.08, 0.9, 0.04),
  new THREE.Vector3(-0.06, 1.8, -0.03),
  new THREE.Vector3(0.04, 2.7, 0.02),
]);
const stemGeo = new THREE.TubeGeometry(stemCurve, 48, 0.12, 18, false);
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
  color: 0x3b751e,
  roughness: 0.65,
  metalness: 0.02,
});
const stemMesh = new THREE.Mesh(stemGeo, stemMat);
stemMesh.castShadow = true;
stemMesh.receiveShadow = true;
sunflowerRoot.add(stemMesh);

// 2. Hojas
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

    const droop = -Math.pow(ny, 1.7) * 0.38;
    const midrib = Math.abs(nx) * 0.05 * Math.sin(ny * Math.PI);
    const ripple = Math.sin(ny * Math.PI * 5) * 0.012 * Math.abs(nx);
    pos.setZ(i, droop + midrib + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createLeafGeometry(1.4, 0.75);
const leafMat = new THREE.MeshStandardMaterial({
  color: 0x306618,
  roughness: 0.6,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

const leafConfigs = [
  { y: 0.7, angle: 0.5, scale: 1.0, pitch: 0.55 },
  { y: 1.15, angle: 2.8, scale: 0.95, pitch: 0.62 },
  { y: 1.6, angle: 5.1, scale: 0.85, pitch: 0.68 },
  { y: 2.1, angle: 1.6, scale: 0.72, pitch: 0.75 },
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

// Receptor floral trasero
const receptacleGeo = new THREE.SphereGeometry(1.02, 36, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
receptacleGeo.scale(1, 0.34, 1);
const receptacleMat = new THREE.MeshStandardMaterial({
  color: 0x366619,
  roughness: 0.72,
});
const receptacle = new THREE.Mesh(receptacleGeo, receptacleMat);
receptacle.position.y = -0.02;
receptacle.castShadow = true;
receptacle.receiveShadow = true;
flowerHead.add(receptacle);

// Brácteas traseras
const bractGeo = createLeafGeometry(0.58, 0.22);
const bractCount = 26;
for (let i = 0; i < bractCount; i++) {
  const a = (i / bractCount) * Math.PI * 2;
  const bractPivot = new THREE.Group();
  bractPivot.rotation.y = a;

  const bract = new THREE.Mesh(bractGeo, leafMat);
  bract.position.set(0, -0.05, 0.88);
  bract.rotation.x = 1.15 + (rng() - 0.5) * 0.2;
  bract.scale.setScalar(0.85 + rng() * 0.25);
  bract.castShadow = true;

  bractPivot.add(bract);
  flowerHead.add(bractPivot);
}

// 4. Semillas en espiral de Fermat
const seedCount = 650;
const seedGeo = new THREE.CylinderGeometry(0.023, 0.014, 0.08, 8);
const seedMat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.05 });
const seedInstanced = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
seedInstanced.castShadow = true;
seedInstanced.receiveShadow = true;

const goldenAngle = Math.PI * (3 - Math.sqrt(5));
const diskRadius = 0.94;

for (let i = 0; i < seedCount; i++) {
  const t = i / (seedCount - 1);
  const r = Math.sqrt(t) * diskRadius;
  const theta = i * goldenAngle;

  const x = Math.cos(theta) * r;
  const z = Math.sin(theta) * r;
  const y = 0.04 + Math.cos(t * Math.PI * 0.45) * 0.09;

  dummy.position.set(x, y, z);
  const outwardTilt = t * 0.42;
  dummy.rotation.set(0, -theta, 0);
  dummy.rotateX(outwardTilt);
  const s = THREE.MathUtils.lerp(0.72, 1.12, t) * (0.9 + rng() * 0.2);
  dummy.scale.set(s, 0.8 + t * 0.5, s);
  dummy.updateMatrix();
  seedInstanced.setMatrixAt(i, dummy.matrix);

  if (t < 0.78) {
    c.setHSL(0.072, 0.68, THREE.MathUtils.lerp(0.11, 0.22, t / 0.78));
  } else {
    c.setHSL(0.115, 0.92, THREE.MathUtils.lerp(0.32, 0.54, (t - 0.78) / 0.22));
  }
  seedInstanced.setColorAt(i, c);
}
seedInstanced.instanceMatrix.needsUpdate = true;
if (seedInstanced.instanceColor) seedInstanced.instanceColor.needsUpdate = true;
flowerHead.add(seedInstanced);

// 5. Pétalos
function createPetalGeometry(length = 1.25, width = 0.34) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.quadraticCurveTo(width * 0.68, length * 0.35, width * 0.42, length * 0.78);
  shape.quadraticCurveTo(0, length * 1.08, -width * 0.42, length * 0.78);
  shape.quadraticCurveTo(-width * 0.68, length * 0.35, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 18);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp(y / length, 0, 1);
    const nx = x / (width || 1);

    const cup = (nx * nx) * 0.06 * Math.sin(ny * Math.PI);
    const arch = Math.sin(ny * Math.PI * 0.85) * 0.14 - Math.pow(ny, 2.2) * 0.18;
    pos.setZ(i, cup + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

const petalGeo = createPetalGeometry(1.28, 0.35);
const petalRings = [
  { count: 34, radius: 0.9, y: 0.04, pitch: 1.38, scale: 1.05, hueShift: 0.0 },
  { count: 38, radius: 0.94, y: 0.01, pitch: 1.52, scale: 0.98, hueShift: -0.012 },
  { count: 32, radius: 0.92, y: -0.02, pitch: 1.66, scale: 0.88, hueShift: 0.01 },
];

petalRings.forEach((ring, ringIdx) => {
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.46,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const inst = new THREE.InstancedMesh(petalGeo, mat, ring.count);
  inst.castShadow = true;
  inst.receiveShadow = true;

  const offsetAngle = (ringIdx * Math.PI) / ring.count;

  for (let i = 0; i < ring.count; i++) {
    const angle = offsetAngle + (i / ring.count) * Math.PI * 2 + (rng() - 0.5) * 0.05;
    const petalPivot = new THREE.Object3D();
    petalPivot.position.set(
      Math.cos(angle) * ring.radius,
      ring.y + (rng() - 0.5) * 0.015,
      Math.sin(angle) * ring.radius
    );
    petalPivot.rotation.order = 'YXZ';
    petalPivot.rotation.y = -angle + Math.PI / 2;
    petalPivot.rotation.x = ring.pitch + (rng() - 0.5) * 0.12;
    petalPivot.rotation.z = (rng() - 0.5) * 0.14;

    const s = ring.scale * (0.9 + rng() * 0.22);
    petalPivot.scale.set(s, s * (0.92 + rng() * 0.18), s);
    petalPivot.updateMatrix();
    inst.setMatrixAt(i, petalPivot.matrix);

    const hue = THREE.MathUtils.clamp(0.122 + ring.hueShift + (rng() - 0.5) * 0.016, 0.06, 0.16);
    const sat = 0.93 + (rng() - 0.5) * 0.06;
    const light = 0.52 + (rng() - 0.5) * 0.09;
    c.setHSL(hue, sat, light);
    inst.setColorAt(i, c);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  flowerHead.add(inst);
});

// --- LÓGICA DE INTERFAZ (MENÚ OCULTO) ---
const menuToggle = document.getElementById('menu-toggle');
const menuClose = document.getElementById('menu-close');
const settingsHud = document.getElementById('settings-hud');

menuToggle.addEventListener('click', (e) => {
  e.stopPropagation();
  settingsHud.classList.toggle('hidden');
});

menuClose.addEventListener('click', () => {
  settingsHud.classList.add('hidden');
});

// Cerrar al hacer clic fuera del menú
document.addEventListener('click', (e) => {
  if (!settingsHud.contains(e.target) && e.target !== menuToggle && !menuToggle.contains(e.target)) {
    settingsHud.classList.add('hidden');
  }
});

const spinSpeedInput = document.getElementById('spin-speed');
const spinSpeedVal = document.getElementById('spin-speed-val');
const swayInput = document.getElementById('sway-amount');
const swayVal = document.getElementById('sway-val');
const tiltInput = document.getElementById('head-tilt');
const tiltVal = document.getElementById('tilt-val');
const toggleSpinBtn = document.getElementById('toggle-spin');
const resetCamBtn = document.getElementById('reset-camera');

let spinSpeed = parseFloat(spinSpeedInput.value);
let swayAmount = parseFloat(swayInput.value);
let isSpinning = true;

spinSpeedInput.addEventListener('input', () => {
  spinSpeed = parseFloat(spinSpeedInput.value);
  spinSpeedVal.textContent = spinSpeed.toFixed(1);
});

swayInput.addEventListener('input', () => {
  swayAmount = parseFloat(swayInput.value);
  swayVal.textContent = swayAmount.toFixed(2);
});

tiltInput.addEventListener('input', () => {
  const tilt = parseFloat(tiltInput.value);
  flowerHead.rotation.x = tilt;
  tiltVal.textContent = tilt.toFixed(2);
});

toggleSpinBtn.addEventListener('click', () => {
  isSpinning = !isSpinning;
  toggleSpinBtn.textContent = isSpinning ? 'Pausar giro' : 'Reanudar giro';
});

resetCamBtn.addEventListener('click', () => {
  camera.position.copy(defaultCamPos);
  controls.target.copy(defaultTarget);
  controls.update();
});

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// Bucle de animación
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const delta = clock.getDelta();
  const elapsed = clock.getElapsedTime();

  // Mover nubes lentamente
  clouds.forEach((cloud) => {
    cloud.userData.angle += cloud.userData.speed * 0.002 * delta;
    cloud.position.x = Math.cos(cloud.userData.angle) * cloud.userData.radius;
    cloud.position.z = Math.sin(cloud.userData.angle) * cloud.userData.radius;
  });

  // Giro sobre su eje vertical
  if (isSpinning) {
    sunflowerRoot.rotation.y += spinSpeed * delta;
  }

  // Brisa / oscilación sutil
  sunflowerRoot.rotation.z = Math.sin(elapsed * 1.3) * swayAmount * 0.22;
  flowerHead.rotation.z = Math.cos(elapsed * 1.05) * swayAmount * 0.32;

  controls.update();
  renderer.render(scene, camera);
}

animate();
