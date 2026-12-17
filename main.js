import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// Generador pseudoaleatorio determinista para consistencia visual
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
scene.fog = new THREE.FogExp2(0x0f1726, 0.022);

const camera = new THREE.PerspectiveCamera(
  45,
  window.innerWidth / window.innerHeight,
  0.1,
  120
);
const defaultCamPos = new THREE.Vector3(0, 3.6, 8.2);
const defaultTarget = new THREE.Vector3(0, 2.2, 0);
camera.position.copy(defaultCamPos);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
container.appendChild(renderer.domElement);

// Controles de órbita y desplazamiento (pan)
const controls = new OrbitControls(camera, renderer.domElement);
controls.target.copy(defaultTarget);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.enablePan = true;
controls.panSpeed = 0.9;
controls.rotateSpeed = 0.85;
controls.zoomSpeed = 1.0;
controls.minDistance = 2.2;
controls.maxDistance = 24;
controls.maxPolarAngle = Math.PI * 0.85;
controls.update();

// Iluminación
const hemiLight = new THREE.HemisphereLight(0xfff4d6, 0x263824, 0.85);
hemiLight.position.set(0, 12, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff0c2, 2.4);
sunLight.position.set(6, 11, 7);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 30;
const d = 6;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const rimLight = new THREE.DirectionalLight(0x9bc4ff, 0.65);
rimLight.position.set(-6, 5, -6);
scene.add(rimLight);

// Suelo / base sutil con recepción de sombras
const groundGeo = new THREE.CircleGeometry(18, 64);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x162419,
  roughness: 0.92,
  metalness: 0.04,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const potGeo = new THREE.CylinderGeometry(0.95, 0.7, 0.55, 32);
const potMat = new THREE.MeshStandardMaterial({
  color: 0x5c3724,
  roughness: 0.78,
  metalness: 0.05,
});
const pot = new THREE.Mesh(potGeo, potMat);
pot.position.y = 0.275;
pot.castShadow = true;
pot.receiveShadow = true;
scene.add(pot);

const soilGeo = new THREE.CylinderGeometry(0.88, 0.88, 0.08, 32);
const soilMat = new THREE.MeshStandardMaterial({
  color: 0x241710,
  roughness: 0.98,
});
const soil = new THREE.Mesh(soilGeo, soilMat);
soil.position.y = 0.53;
soil.receiveShadow = true;
scene.add(soil);

// --- CONSTRUCCIÓN DEL GIRASOL ---
// sunflowerRoot gira sobre su propio eje vertical (Y) y oscila con la brisa
const sunflowerRoot = new THREE.Group();
sunflowerRoot.position.y = 0.52;
scene.add(sunflowerRoot);

// 1. Tallo curvo orgánico
const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.08, 1.1, 0.04),
  new THREE.Vector3(-0.06, 2.2, -0.03),
  new THREE.Vector3(0.04, 3.3, 0.02),
]);
const stemGeo = new THREE.TubeGeometry(stemCurve, 48, 0.13, 20, false);
// Adelgazar ligeramente el tallo hacia arriba
const stemPos = stemGeo.attributes.position;
const tempV = new THREE.Vector3();
for (let i = 0; i < stemPos.count; i++) {
  tempV.fromBufferAttribute(stemPos, i);
  const t = THREE.MathUtils.clamp(tempV.y / 3.3, 0, 1);
  const center = stemCurve.getPointAt(t);
  const scale = THREE.MathUtils.lerp(1.15, 0.72, t);
  tempV.sub(center).multiplyScalar(scale).add(center);
  stemPos.setXYZ(i, tempV.x, tempV.y, tempV.z);
}
stemGeo.computeVertexNormals();

const stemMat = new THREE.MeshStandardMaterial({
  color: 0x3f7d20,
  roughness: 0.68,
  metalness: 0.02,
});
const stemMesh = new THREE.Mesh(stemGeo, stemMat);
stemMesh.castShadow = true;
stemMesh.receiveShadow = true;
sunflowerRoot.add(stemMesh);

// 2. Función auxiliar para crear una hoja detallada con curvatura y nervadura
function createLeafGeometry(length = 1.5, maxWidth = 0.78) {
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

    // Caída natural hacia la punta y ligero canal central (nervadura)
    const droop = -Math.pow(ny, 1.7) * 0.42;
    const midrib = Math.abs(nx) * 0.06 * Math.sin(ny * Math.PI);
    const ripple = Math.sin(ny * Math.PI * 5) * 0.015 * Math.abs(nx);
    pos.setZ(i, droop + midrib + ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createLeafGeometry(1.55, 0.82);
const leafMat = new THREE.MeshStandardMaterial({
  color: 0x356e1b,
  roughness: 0.58,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

const leafConfigs = [
  { y: 0.85, angle: 0.4, scale: 1.05, pitch: 0.55 },
  { y: 1.35, angle: 2.75, scale: 1.0, pitch: 0.62 },
  { y: 1.9, angle: 5.05, scale: 0.88, pitch: 0.68 },
  { y: 2.45, angle: 1.55, scale: 0.72, pitch: 0.75 },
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

// 3. Cabeza floral (inclinable mediante control de usuario)
const flowerHead = new THREE.Group();
const topPoint = stemCurve.getPointAt(1);
flowerHead.position.copy(topPoint);
flowerHead.rotation.x = 0.22; // Inclinación inicial hacia el frente/arriba
sunflowerRoot.add(flowerHead);

// Receptor / base verde detrás de la flor
const receptacleGeo = new THREE.SphereGeometry(1.08, 36, 24, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.5);
receptacleGeo.scale(1, 0.36, 1);
const receptacleMat = new THREE.MeshStandardMaterial({
  color: 0x3b6e1c,
  roughness: 0.75,
});
const receptacle = new THREE.Mesh(receptacleGeo, receptacleMat);
receptacle.position.y = -0.03;
receptacle.castShadow = true;
receptacle.receiveShadow = true;
flowerHead.add(receptacle);

// Brácteas (sépalos/hojas pequeñas alrededor de la base de la flor)
const bractGeo = createLeafGeometry(0.62, 0.24);
const bractCount = 26;
for (let i = 0; i < bractCount; i++) {
  const a = (i / bractCount) * Math.PI * 2;
  const bractPivot = new THREE.Group();
  bractPivot.rotation.y = a;

  const bract = new THREE.Mesh(bractGeo, leafMat);
  bract.position.set(0, -0.06, 0.92);
  bract.rotation.x = 1.15 + (rng() - 0.5) * 0.2;
  bract.scale.setScalar(0.85 + rng() * 0.25);
  bract.castShadow = true;

  bractPivot.add(bract);
  flowerHead.add(bractPivot);
}

// 4. Disco central con semillas / flósculos en espiral de Fermat (InstancedMesh)
const seedCount = 620;
const seedGeo = new THREE.CylinderGeometry(0.024, 0.015, 0.085, 8);
const seedMat = new THREE.MeshStandardMaterial({
  roughness: 0.72,
  metalness: 0.05,
});
const seedInstanced = new THREE.InstancedMesh(seedGeo, seedMat, seedCount);
seedInstanced.castShadow = true;
seedInstanced.receiveShadow = true;

const goldenAngle = Math.PI * (3 - Math.sqrt(5)); // ~137.508°
const diskRadius = 0.96;
const dummy = new THREE.Object3D();
const color = new THREE.Color();

for (let i = 0; i < seedCount; i++) {
  const t = i / (seedCount - 1);
  const r = Math.sqrt(t) * diskRadius;
  const theta = i * goldenAngle;

  const x = Math.cos(theta) * r;
  const z = Math.sin(theta) * r;
  // Ligera curvatura convexa del disco
  const y = 0.04 + Math.cos(t * Math.PI * 0.45) * 0.09;

  dummy.position.set(x, y, z);
  // Inclinar ligeramente hacia afuera conforme se alejan del centro
  const outwardTilt = t * 0.42;
  dummy.rotation.set(0, -theta, 0);
  dummy.rotateX(outwardTilt);
  const s = THREE.MathUtils.lerp(0.75, 1.15, t) * (0.9 + rng() * 0.2);
  dummy.scale.set(s, 0.8 + t * 0.5, s);
  dummy.updateMatrix();
  seedInstanced.setMatrixAt(i, dummy.matrix);

  // Degradado de marrón oscuro en el centro a amarillo/ámbar cerca del borde
  if (t < 0.78) {
    color.setHSL(0.075, 0.65, THREE.MathUtils.lerp(0.11, 0.22, t / 0.78));
  } else {
    color.setHSL(0.115, 0.92, THREE.MathUtils.lerp(0.32, 0.54, (t - 0.78) / 0.22));
  }
  seedInstanced.setColorAt(i, color);
}
seedInstanced.instanceMatrix.needsUpdate = true;
if (seedInstanced.instanceColor) seedInstanced.instanceColor.needsUpdate = true;
flowerHead.add(seedInstanced);

// 5. Pétalos en múltiples anillos con forma curvada y variación orgánica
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

    // Curvatura en cuchara y arqueo hacia arriba/afuera
    const cup = (nx * nx) * 0.06 * Math.sin(ny * Math.PI);
    const arch = Math.sin(ny * Math.PI * 0.85) * 0.14 - Math.pow(ny, 2.2) * 0.18;
    pos.setZ(i, cup + arch);
  }
  geo.computeVertexNormals();
  return geo;
}

const petalGeo = createPetalGeometry(1.28, 0.35);
const petalRings = [
  { count: 34, radius: 0.92, y: 0.04, pitch: 1.38, scale: 1.05, hueShift: 0.0 },
  { count: 38, radius: 0.96, y: 0.01, pitch: 1.52, scale: 0.98, hueShift: -0.012 },
  { count: 32, radius: 0.94, y: -0.02, pitch: 1.66, scale: 0.88, hueShift: 0.01 },
];

petalRings.forEach((ring, ringIdx) => {
  const mat = new THREE.MeshStandardMaterial({
    roughness: 0.48,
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
    // Orientar para que +Y del pétalo apunte radialmente hacia afuera
    petalPivot.rotation.order = 'YXZ';
    petalPivot.rotation.y = -angle + Math.PI / 2;
    petalPivot.rotation.x = ring.pitch + (rng() - 0.5) * 0.12;
    petalPivot.rotation.z = (rng() - 0.5) * 0.14;

    const s = ring.scale * (0.9 + rng() * 0.22);
    petalPivot.scale.set(s, s * (0.92 + rng() * 0.18), s);
    petalPivot.updateMatrix();
    inst.setMatrixAt(i, petalPivot.matrix);

    const hue = THREE.MathUtils.clamp(0.125 + ring.hueShift + (rng() - 0.5) * 0.018, 0.06, 0.16);
    const sat = 0.92 + (rng() - 0.5) * 0.08;
    const light = 0.52 + (rng() - 0.5) * 0.09;
    color.setHSL(hue, sat, light);
    inst.setColorAt(i, color);
  }

  inst.instanceMatrix.needsUpdate = true;
  if (inst.instanceColor) inst.instanceColor.needsUpdate = true;
  flowerHead.add(inst);
});

// --- CONTROLES DE UI ---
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

// Redimensionamiento responsivo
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

  // Rotación sobre su propio eje vertical
  if (isSpinning) {
    sunflowerRoot.rotation.y += spinSpeed * delta;
  }

  // Oscilación suave tipo brisa (sin interferir con el giro ni con los controles de cámara)
  sunflowerRoot.rotation.z = Math.sin(elapsed * 1.4) * swayAmount * 0.25;
  flowerHead.rotation.z = Math.cos(elapsed * 1.1) * swayAmount * 0.35;

  controls.update();
  renderer.render(scene, camera);
}

animate();
