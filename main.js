seedInstanced.instanceMatrix.needsUpdate = true;
if (seedInstanced.instanceColor) seedInstanced.instanceColor.needsUpdate = true;
flowerHead.add(seedInstanced);

// 5. Pétalos alrededor del disco
function createPetalGeometry(length = 1.05, width = 0.28) {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.bezierCurveTo(width * 0.7, length * 0.25, width * 0.65, length * 0.78, 0, length);
  shape.bezierCurveTo(-width * 0.65, length * 0.78, -width * 0.7, length * 0.25, 0, 0);

  const geo = new THREE.ShapeGeometry(shape, 16);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const ny = THREE.MathUtils.clamp(y / length, 0, 1);
    const nx = x / (width || 1);

    const cup = -Math.pow(nx, 2) * 0.045 * Math.sin(ny * Math.PI);
    const lift = Math.sin(ny * Math.PI * 0.85) * 0.14 - Math.pow(ny, 2.2) * 0.12;
    pos.setZ(i, cup + lift);
  }
  geo.computeVertexNormals();
  return geo;
}

const petalGeo = createPetalGeometry(1.08, 0.26);
const petalMat = new THREE.MeshStandardMaterial({
  color: 0xffc819,
  roughness: 0.45,
  metalness: 0.02,
  side: THREE.DoubleSide,
});

const petalLayers = [
  { count: 28, radius: 0.88, y: 0.01, pitch: 1.22, scale: 1.05 },
  { count: 32, radius: 0.91, y: -0.02, pitch: 1.38, scale: 0.96 },
];

petalLayers.forEach((layer, layerIdx) => {
  for (let i = 0; i < layer.count; i++) {
    const angle = (i / layer.count) * Math.PI * 2 + layerIdx * 0.11;
    const pivot = new THREE.Group();
    pivot.rotation.y = angle;

    const petal = new THREE.Mesh(petalGeo, petalMat);
    petal.position.set(0, layer.y, layer.radius);
    petal.rotation.x = layer.pitch + (rng() - 0.5) * 0.08;
    petal.rotation.z = (rng() - 0.5) * 0.08;
    petal.scale.setScalar(layer.scale * (0.92 + rng() * 0.16));
    petal.castShadow = true;
    petal.receiveShadow = true;

    pivot.add(petal);
    flowerHead.add(pivot);
  }
});

// --- CONTROLES DEL HUD ---
const menuToggle = document.getElementById('menu-toggle');
const menuClose = document.getElementById('menu-close');
const settingsHud = document.getElementById('settings-hud');
const timeOfDaySelect = document.getElementById('time-of-day');
const toggleMusicBtn = document.getElementById('toggle-music');
const musicVolumeInput = document.getElementById('music-volume');
const musicStatus = document.getElementById('music-status');
const spinSpeedInput = document.getElementById('spin-speed');
const spinSpeedVal = document.getElementById('spin-speed-val');
const swayAmountInput = document.getElementById('sway-amount');
const swayVal = document.getElementById('sway-val');
const headTiltInput = document.getElementById('head-tilt');
const tiltVal = document.getElementById('tilt-val');
const toggleSpinBtn = document.getElementById('toggle-spin');
const resetCameraBtn = document.getElementById('reset-camera');
const bgMusic = document.getElementById('bg-music');

let spinSpeed = parseFloat(spinSpeedInput.value);
let swayAmount = parseFloat(swayAmountInput.value);
let baseTilt = parseFloat(headTiltInput.value);
let isSpinning = true;

menuToggle.addEventListener('click', () => settingsHud.classList.toggle('hidden'));
menuClose.addEventListener('click', () => settingsHud.classList.add('hidden'));

spinSpeedInput.addEventListener('input', () => {
  spinSpeed = parseFloat(spinSpeedInput.value);
  spinSpeedVal.textContent = spinSpeed.toFixed(1);
});

swayAmountInput.addEventListener('input', () => {
  swayAmount = parseFloat(swayAmountInput.value);
  swayVal.textContent = swayAmount.toFixed(2);
});

headTiltInput.addEventListener('input', () => {
  baseTilt = parseFloat(headTiltInput.value);
  tiltVal.textContent = baseTilt.toFixed(2);
});

toggleSpinBtn.addEventListener('click', () => {
  isSpinning = !isSpinning;
  toggleSpinBtn.textContent = isSpinning ? 'Pausar giro' : 'Reanudar giro';
});

resetCameraBtn.addEventListener('click', () => {
  camera.position.copy(defaultCamPos);
  controls.target.copy(defaultTarget);
  controls.update();
});

// Momentos del día
const presets = {
  day: {
    sky: 0x7ec0ee,
    fog: 0x9bd0f2,
    sunColor: 0xfff7dc,
    sunIntensity: 2.5,
    sunPos: [11, 16, 10],
    hemiSky: 0xc8e8ff,
    hemiGround: 0x3b5e28,
    hemiIntensity: 1.15,
    starOpacity: 0.0,
    cloudColor: 0xffffff,
  },
  sunset: {
    sky: 0xe87a5d,
    fog: 0xf09c67,
    sunColor: 0xffa94d,
    sunIntensity: 2.8,
    sunPos: [-14, 5.5, 10],
    hemiSky: 0xffb88c,
    hemiGround: 0x2d3b1e,
    hemiIntensity: 0.95,
    starOpacity: 0.15,
    cloudColor: 0xffcfa8,
  },
  night: {
    sky: 0x0b162c,
    fog: 0x101f3d,
    sunColor: 0x8fb8ff,
    sunIntensity: 0.75,
    sunPos: [-10, 14, -10],
    hemiSky: 0x284378,
    hemiGround: 0x132414,
    hemiIntensity: 0.55,
    starOpacity: 0.95,
    cloudColor: 0x2a3d66,
  },
};

function applyTimeOfDay(mode) {
  const p = presets[mode] || presets.day;
  skyColor.setHex(p.sky);
  fogColor.setHex(p.fog);
  scene.fog.color.copy(fogColor);
  document.body.style.background = `#${p.sky.toString(16).padStart(6, '0')}`;

  sunLight.color.setHex(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(...p.sunPos);

  hemiLight.color.setHex(p.hemiSky);
  hemiLight.groundColor.setHex(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;

  starMat.opacity = p.starOpacity;
  cloudMat.color.setHex(p.cloudColor);
}

timeOfDaySelect.addEventListener('change', (e) => applyTimeOfDay(e.target.value));
applyTimeOfDay(timeOfDaySelect.value);

// Música
bgMusic.volume = parseFloat(musicVolumeInput.value);
musicVolumeInput.addEventListener('input', () => {
  bgMusic.volume = parseFloat(musicVolumeInput.value);
});

toggleMusicBtn.addEventListener('click', async () => {
  if (bgMusic.paused) {
    try {
      await bgMusic.play();
      toggleMusicBtn.textContent = 'Pausar';
      musicStatus.textContent = 'Reproduciendo La Medalla.';
    } catch {
      musicStatus.innerHTML = 'No se pudo reproducir <code>la-medalla.mp3</code>.';
    }
  } else {
    bgMusic.pause();
    toggleMusicBtn.textContent = 'Reproducir';
    musicStatus.textContent = 'Pausada.';
  }
});

// Redimensionar ventana
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// --- BUCLE DE ANIMACIÓN ---
const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);
  const elapsed = clock.getElapsedTime();

  if (isSpinning) {
    flowerHead.rotation.y += spinSpeed * 0.015;
  }
  flowerHead.rotation.x = baseTilt + Math.sin(elapsed * 1.4) * swayAmount * 0.25;
  sunflowerRoot.rotation.z = Math.sin(elapsed * 1.1) * swayAmount * 0.18;

  // Nubes
  for (const cloud of clouds) {
    cloud.userData.angle += cloud.userData.speed * 0.002;
    cloud.position.x = Math.cos(cloud.userData.angle) * cloud.userData.radius;
    cloud.position.z = Math.sin(cloud.userData.angle) * cloud.userData.radius;
    cloud.lookAt(0, cloud.position.y, 0);
  }

  // Polen flotante
  const pAttr = pollenGeo.attributes.position;
  for (let i = 0; i < pollenCount; i++) {
    const s = pollenSeeds[i];
    pAttr.setXYZ(
      i,
      s.baseX + Math.sin(elapsed * s.speed + s.phase) * s.drift,
      s.baseY + Math.cos(elapsed * s.speed * 0.8 + s.phase) * (s.drift * 0.7),
      s.baseZ + Math.sin(elapsed * s.speed * 0.6 + s.phase) * s.drift
    );
  }
  pAttr.needsUpdate = true;

  controls.update();
  renderer.render(scene, camera);
}

animate();
                        
