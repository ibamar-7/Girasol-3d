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
  opacity: 0.92,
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

// Prado y pasto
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
    pos.setZ(i, droop + midrib);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createLeafGeometry(1.42, 0.76);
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

const centerGeo = new THREE.CylinderGeometry(0.92, 0.96, 0.16, 32);
const centerMat = new THREE.MeshStandardMaterial({ color: 0x3b2312, roughness: 0.8 });
const center = new THREE.Mesh(centerGeo, centerMat);
center.castShadow = true;
center.receiveShadow = true;
flowerHead.add(center);

const petalGeo = createLeafGeometry(0.95, 0.24);
const petalMat = new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.48, side: THREE.DoubleSide });
for (let i = 0; i < 42; i++) {
  const pivot = new THREE.Group();
  pivot.rotation.y = (i / 42) * Math.PI * 2;
  const petal = new THREE.Mesh(petalGeo, petalMat);
  petal.position.set(0, 0.03, 0.86);
  petal.rotation.x = Math.PI * 0.42;
  petal.castShadow = true;
  pivot.add(petal);
  flowerHead.add(pivot);
}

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
  day:    { sky: 0x7ec0ee, fog: 0x9bd0f2, sun: 0xfff7dc, sunInt: 2.5, hemi: 1.15, cloud: 0xffffff },
  sunset: { sky: 0xf48c5b, fog: 0xf7a974, sun: 0xff9e44, sunInt: 2.8, hemi: 0.95, cloud: 0xffc7a3 },
  night:  { sky: 0x0b1326, fog: 0x111d38, sun: 0x9bb8ff, sunInt: 0.85, hemi: 0.55, cloud: 0x2c3e66 },
};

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
  
