import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const container = document.getElementById('scene-container');
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x7ec0ee);
scene.fog = new THREE.FogExp2(0x9bd0f2, 0.012);

const camera = new THREE.PerspectiveCamera(45, window.innerWidth / window.innerHeight, 0.1, 160);
camera.position.set(0, 3.1, 7.6);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
container.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.9, 0);
controls.enableDamping = true;
controls.maxPolarAngle = Math.PI * 0.5;
controls.update();

// Luces
const hemiLight = new THREE.HemisphereLight(0xd8f0ff, 0x365c22, 1.15);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xfff6d6, 2.3);
sunLight.position.set(10, 16, 10);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
scene.add(sunLight);

// Suelo y pasto
function getGroundY(x, z) {
  return Math.sin(x * 0.09) * Math.cos(z * 0.09) * 0.35;
}

const groundGeo = new THREE.PlaneGeometry(70, 70, 60, 60);
const gPos = groundGeo.attributes.position;
for (let i = 0; i < gPos.count; i++) {
  const x = gPos.getX(i);
  const y = gPos.getY(i);
  gPos.setZ(i, getGroundY(x, -y));
}
groundGeo.computeVertexNormals();

const groundMat = new THREE.MeshStandardMaterial({ color: 0x336922, roughness: 0.9 });
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

const grassCount = 6000;
const bladeGeo = new THREE.ConeGeometry(0.016, 0.34, 3);
bladeGeo.translate(0, 0.17, 0);
const bladeMat = new THREE.MeshStandardMaterial({ roughness: 0.8 });
const grass = new THREE.InstancedMesh(bladeGeo, bladeMat, grassCount);
grass.receiveShadow = true;

const dummy = new THREE.Object3D();
const color = new THREE.Color();

for (let i = 0; i < grassCount; i++) {
  const r = 0.6 + Math.random() * 16;
  const a = Math.random() * Math.PI * 2;
  const x = Math.cos(a) * r;
  const z = Math.sin(a) * r;
  const y = getGroundY(x, z);

  dummy.position.set(x, y - 0.02, z);
  dummy.rotation.set((Math.random() - 0.5) * 0.25, Math.random() * Math.PI, (Math.random() - 0.5) * 0.25);
  const s = 0.7 + Math.random() * 0.9;
  dummy.scale.set(s, s * (0.8 + Math.random() * 0.6), s);
  dummy.updateMatrix();
  grass.setMatrixAt(i, dummy.matrix);

  color.setHSL(0.245 + (Math.random() - 0.5) * 0.04, 0.65, 0.32 + Math.random() * 0.16);
  grass.setColorAt(i, color);
}
grass.instanceMatrix.needsUpdate = true;
if (grass.instanceColor) grass.instanceColor.needsUpdate = true;
scene.add(grass);

// Nubes
const clouds = [];
const puffGeo = new THREE.SphereGeometry(1.4, 16, 14);
const cloudMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95, transparent: true, opacity: 0.92 });

for (let i = 0; i < 10; i++) {
  const cloud = new THREE.Group();
  for (let j = 0; j < 6; j++) {
    const puff = new THREE.Mesh(puffGeo, cloudMat);
    puff.position.set((j - 2.5) * 1.1, (Math.random() - 0.5) * 0.6, (Math.random() - 0.5) * 1.4);
    puff.scale.set(1.3, 0.8, 1.1);
    cloud.add(puff);
  }
  const angle = (i / 10) * Math.PI * 2;
  const radius = 34 + Math.random() * 14;
  cloud.position.set(Math.cos(angle) * radius, 15 + Math.random() * 5, Math.sin(angle) * radius);
  cloud.userData = { angle, radius, speed: 0.015 + Math.random() * 0.015 };
  scene.add(cloud);
  clouds.push(cloud);
}

// Girasol
const sunflower = new THREE.Group();
scene.add(sunflower);

const stemCurve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 0, 0),
  new THREE.Vector3(0.06, 0.9, 0.03),
  new THREE.Vector3(-0.05, 1.8, -0.02),
  new THREE.Vector3(0.03, 2.7, 0.01),
]);
const stemGeo = new THREE.TubeGeometry(stemCurve, 36, 0.11, 16, false);
const stemMat = new THREE.MeshStandardMaterial({ color: 0x3b751e, roughness: 0.65 });
const stem = new THREE.Mesh(stemGeo, stemMat);
stem.castShadow = true;
sunflower.add(stem);

function createPetalShape(len = 0.95, wid = 0.24) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(wid, len * 0.25, wid * 1.1, len * 0.65, 0, len);
  shape.bezierCurveTo(-wid * 1.1, len * 0.65, -wid, len * 0.25, 0, 0);
  const geo = new THREE.ShapeGeometry(shape, 12);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    pos.setZ(i, -Math.pow(y / len, 1.6) * 0.18);
  }
  geo.computeVertexNormals();
  return geo;
}

const leafGeo = createPetalShape(1.35, 0.72);
const leafMat = new THREE.MeshStandardMaterial({ color: 0x326919, roughness: 0.6, side: THREE.DoubleSide });
[[0.7, 0.5, 0.6], [1.2, 2.8, 0.65], [1.7, 5.0, 0.7]].forEach(([y, ang, pitch]) => {
  const pivot = new THREE.Group();
  pivot.position.y = y;
  pivot.rotation.y = ang;
  const leaf = new THREE.Mesh(leafGeo, leafMat);
  leaf.rotation.x = Math.PI / 2 - pitch;
  leaf.castShadow = true;
  pivot.add(leaf);
  sunflower.add(pivot);
});

const head = new THREE.Group();
head.position.copy(stemCurve.getPointAt(1));
head.rotation.x = 0.25;
sunflower.add(head);

const centerGeo = new THREE.CylinderGeometry(0.9, 0.95, 0.16, 28);
const centerMat = new THREE.MeshStandardMaterial({ color: 0x3b2312, roughness: 0.8 });
const center = new THREE.Mesh(centerGeo, centerMat);
center.castShadow = true;
center.receiveShadow = true;
head.add(center);

const petalGeo = createPetalShape(0.95, 0.23);
const petalMat = new THREE.MeshStandardMaterial({ color: 0xffd43b, roughness: 0.45, side: THREE.DoubleSide });
const petals = 40;
for (let i = 0; i < petals; i++) {
  const pivot = new THREE.Group();
  pivot.rotation.y = (i / petals) * Math.PI * 2;
  const petal = new THREE.Mesh(petalGeo, petalMat);
  petal.position.set(0, 0.04, 0.86);
  petal.rotation.x = Math.PI * 0.42;
  petal.castShadow = true;
  pivot.add(petal);
  head.add(pivot);
}

// Menú y controles simples
const dotsBtn = document.getElementById('dots-btn');
const menuPanel = document.getElementById('menu-panel');
const rotInput = document.getElementById('rot-speed');
const oscInput = document.getElementById('osc-speed');
const rotVal = document.getElementById('rot-val');
const oscVal = document.getElementById('osc-val');
const timeSelect = document.getElementById('time-day');

dotsBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  menuPanel.classList.toggle('hidden');
});

document.addEventListener('click', (e) => {
  if (!menuPanel.classList.contains('hidden') && !menuPanel.contains(e.target)) {
    menuPanel.classList.add('hidden');
  }
});

let rotSpeed = parseFloat(rotInput.value);
let oscSpeed = parseFloat(oscInput.value);

rotInput.addEventListener('input', () => {
  rotSpeed = parseFloat(rotInput.value);
  rotVal.textContent = rotSpeed.toFixed(1);
});

oscInput.addEventListener('input', () => {
  oscSpeed = parseFloat(oscInput.value);
  oscVal.textContent = oscSpeed.toFixed(1);
});

const times = {
  day:    { bg: 0x7ec0ee, fog: 0x9bd0f2, sun: 0xfff6d6, sunInt: 2.3, hemi: 1.15, cloud: 0xffffff },
  sunset: { bg: 0xf28c5b, fog: 0xf5a678, sun: 0xff9d42, sunInt: 2.5, hemi: 0.9,  cloud: 0xffc8a8 },
  night:  { bg: 0x0e182e, fog: 0x15223d, sun: 0x8fb0ff, sunInt: 0.8, hemi: 0.5,  cloud: 0x334770 },
};

function setTimeOfDay(key) {
  const t = times[key] || times.day;
  scene.background = new THREE.Color(t.bg);
  scene.fog.color.setHex(t.fog);
  sunLight.color.setHex(t.sun);
  sunLight.intensity = t.sunInt;
  hemiLight.intensity = t.hemi;
  cloudMat.color.setHex(t.cloud);
}

timeSelect.addEventListener('change', () => setTimeOfDay(timeSelect.value));
setTimeOfDay(timeSelect.value);

// Animación
let elapsed = 0;
let last = performance.now();

function animate(now) {
  const dt = Math.min((now - last) / 1000, 0.05);
  last = now;
  elapsed += dt;

  sunflower.rotation.y += rotSpeed * dt;
  sunflower.rotation.z = Math.sin(elapsed * oscSpeed * 1.8) * 0.1;

  for (const cl of clouds) {
    cl.userData.angle += cl.userData.speed * dt;
    cl.position.x = Math.cos(cl.userData.angle) * cl.userData.radius;
    cl.position.z = Math.sin(cl.userData.angle) * cl.userData.radius;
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
});
