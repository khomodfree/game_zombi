import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ==========================================
// DEAD ZONE - LOW POLY WORLD
// ==========================================

const MAP_SIZE = 500;
const SEGMENTS = 150;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d5);
scene.fog = new THREE.Fog(0x87b8d5, 120, 420);

// CAMERA
const camera = new THREE.PerspectiveCamera(
  75,
  innerWidth / innerHeight,
  0.1,
  800
);

camera.rotation.order = "YXZ";

// RENDERER
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;

document.body.appendChild(renderer.domElement);

// LIGHT
scene.add(
  new THREE.HemisphereLight(0xc9e8ff, 0x59634a, 2)
);

const sunlight = new THREE.DirectionalLight(0xffe5bd, 1.5);
sunlight.position.set(-100, 180, -80);
scene.add(sunlight);

// ==========================================
// RANDOM
// ==========================================

function random(seed) {
  const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return value - Math.floor(value);
}

// ==========================================
// TERRAIN
// ==========================================

const hills = [
  [-100, 20, 32, 55],
  [100, 80, 38, 65],
  [-160, -110, 42, 60],
  [130, -130, 35, 55],
  [30, 170, 30, 55],
  [-40, -190, 48, 65],
  [190, 160, 40, 60],
  [-200, 120, 45, 65],
  [190, -190, 50, 65]
];

function getHeight(x, z) {
  let h = 0;

  // Gentle natural terrain
  h += Math.sin(x * 0.018) * 1.5;
  h += Math.cos(z * 0.016) * 1.5;
  h += Math.sin((x + z) * 0.012) * 1.2;

  // Rolling hills
  for (const [hx, hz, height, size] of hills) {
    const dx = x - hx;
    const dz = z - hz;

    const distance = Math.sqrt(dx * dx + dz * dz);
    const t = distance / size;

    if (t < 2.2) {
      h += height * Math.pow(
        Math.max(0, 1 - t / 2.2),
        1.7
      );
    }
  }

  // Mountain wall around the map
  const edge = Math.max(Math.abs(x), Math.abs(z));

  if (edge > 185) {
    const t = THREE.MathUtils.clamp(
      (edge - 185) / 65,
      0,
      1
    );

    h += t * 55;
    h += Math.sin(x * 0.045) * t * 9;
    h += Math.cos(z * 0.04) * t * 8;
  }

  return h;
}

// Terrain geometry
const terrainGeometry = new THREE.PlaneGeometry(
  MAP_SIZE,
  MAP_SIZE,
  SEGMENTS,
  SEGMENTS
);

const positions = terrainGeometry.attributes.position;

for (let i = 0; i < positions.count; i++) {
  const x = positions.getX(i);
  const z = -positions.getY(i);

  positions.setZ(i, getHeight(x, z));
}

terrainGeometry.computeVertexNormals();

// Low-poly terrain material
const terrainMaterial = new THREE.MeshLambertMaterial({
  color: 0x779b55,
  flatShading: true
});

const terrain = new THREE.Mesh(
  terrainGeometry,
  terrainMaterial
);

terrain.rotation.x = -Math.PI / 2;
scene.add(terrain);

// ==========================================
// TREES
// ==========================================

const treeGroup = new THREE.Group();
scene.add(treeGroup);

const trunkGeometry = new THREE.CylinderGeometry(
  0.35, 0.55, 3, 5
);

const trunkMaterial = new THREE.MeshLambertMaterial({
  color: 0x725039,
  flatShading: true
});

const leafMaterials = [
  new THREE.MeshLambertMaterial({
    color: 0x315b35,
    flatShading: true
  }),
  new THREE.MeshLambertMaterial({
    color: 0x426d3c,
    flatShading: true
  }),
  new THREE.MeshLambertMaterial({
    color: 0x547d43,
    flatShading: true
  })
];

const leafGeometry = new THREE.ConeGeometry(
  2.8, 5, 5
);

function createTree(x, z, seed) {
  const tree = new THREE.Group();

  const height = 0.8 + random(seed) * 0.6;
  tree.scale.setScalar(height);

  const trunk = new THREE.Mesh(
    trunkGeometry,
    trunkMaterial
  );

  trunk.position.y = 1.5;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const leaves = new THREE.Mesh(
      leafGeometry,
      leafMaterials[
        Math.floor(random(seed + i * 13) * leafMaterials.length)
      ]
    );

    leaves.position.y = 3.2 + i * 1.5;
    leaves.scale.set(
      1 - i * 0.12,
      1,
      1 - i * 0.12
    );

    tree.add(leaves);
  }

  tree.position.set(
    x,
    getHeight(x, z),
    z
  );

  tree.rotation.y = random(seed + 100) * Math.PI * 2;

  treeGroup.add(tree);
}

// Forest placement
let treeCount = 0;

for (let x = -230; x <= 230; x += 12) {
  for (let z = -230; z <= 230; z += 12) {
    const seed = x * 17 + z * 31;

    // Leave the center open for the future town
    const distanceFromCenter = Math.hypot(x, z);

    if (distanceFromCenter < 65) continue;

    if (random(seed) > 0.38) continue;

    // Leave some open spaces
    const terrainHeight = getHeight(x, z);

    if (terrainHeight > 48) continue;

    createTree(
      x + random(seed + 1) * 5,
      z + random(seed + 2) * 5,
      seed
    );

    treeCount++;

    if (treeCount >= 420) break;
  }

  if (treeCount >= 420) break;
}

// ==========================================
// LOW POLY CLOUDS
// ==========================================

const cloudGroup = new THREE.Group();
scene.add(cloudGroup);

const cloudMaterial = new THREE.MeshLambertMaterial({
  color: 0xf1f4ee,
  flatShading: true
});

function createCloud(x, y, z, seed) {
  const cloud = new THREE.Group();

  for (let i = 0; i < 5; i++) {
    const size = 4 + random(seed + i) * 5;

    const puff = new THREE.Mesh(
      new THREE.IcosahedronGeometry(size, 0),
      cloudMaterial
    );

    puff.position.set(
      (random(seed + i * 4) - 0.5) * 15,
      random(seed + i * 7) * 3,
      (random(seed + i * 9) - 0.5) * 10
    );

    cloud.add(puff);
  }

  cloud.position.set(x, y, z);
  cloud.userData.speed = 1 + random(seed) * 2;

  cloudGroup.add(cloud);
}

for (let i = 0; i < 18; i++) {
  createCloud(
    (random(i + 10) - 0.5) * 600,
    65 + random(i + 20) * 35,
    (random(i + 30) - 0.5) * 600,
    i * 100
  );
}

// ==========================================
// CAMERA START
// ==========================================

camera.position.set(
  0,
  getHeight(0, 0) + 1.7,
  0
);

// ==========================================
// KEYBOARD
// ==========================================

const keys = {};

addEventListener("keydown", e => {
  keys[e.code] = true;
});

addEventListener("keyup", e => {
  keys[e.code] = false;
});

// ==========================================
// JOYSTICK
// ==========================================

const joystick = document.getElementById("joystick");
const stick = document.getElementById("stick");

let moveX = 0;
let moveY = 0;
let joyId = null;

function updateJoystick(e) {
  const rect = joystick.getBoundingClientRect();

  let x = e.clientX - rect.left - rect.width / 2;
  let y = e.clientY - rect.top - rect.height / 2;

  const distance = Math.hypot(x, y);
  const max = 36;

  if (distance > max) {
    x *= max / distance;
    y *= max / distance;
  }

  moveX = x / max;
  moveY = y / max;

  stick.style.transform = `translate(${x}px, ${y}px)`;
}

joystick.addEventListener("pointerdown", e => {
  joyId = e.pointerId;
  joystick.setPointerCapture(joyId);
  updateJoystick(e);
});

joystick.addEventListener("pointermove", e => {
  if (e.pointerId === joyId) updateJoystick(e);
});

function resetJoystick(e) {
  if (e.pointerId !== joyId) return;

  joyId = null;
  moveX = 0;
  moveY = 0;

  stick.style.transform = "translate(0,0)";
}

joystick.addEventListener("pointerup", resetJoystick);
joystick.addEventListener("pointercancel", resetJoystick);

// ==========================================
// CAMERA LOOK
// ==========================================

let yaw = 0;
let pitch = -0.12;

let lookId = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse") return;

  lookId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
});

renderer.domElement.addEventListener("pointermove", e => {
  if (e.pointerId !== lookId) return;

  yaw -= (e.clientX - lastX) * 0.004;
  pitch -= (e.clientY - lastY) * 0.004;

  pitch = THREE.MathUtils.clamp(
    pitch,
    -1.4,
    1.4
  );

  lastX = e.clientX;
  lastY = e.clientY;
});

function stopLook(e) {
  if (e.pointerId === lookId) lookId = null;
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// ==========================================
// GAME LOOP
// ==========================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  let forward = 0;
  let side = 0;

  if (keys.KeyW || keys.ArrowUp) forward++;
  if (keys.KeyS || keys.ArrowDown) forward--;

  if (keys.KeyD || keys.ArrowRight) side++;
  if (keys.KeyA || keys.ArrowLeft) side--;

  forward -= moveY;
  side += moveX;

  const length = Math.hypot(forward, side);

  if (length > 1) {
    forward /= length;
    side /= length;
  }

  const speed = 6 * delta;

  camera.position.x += (
    -Math.sin(yaw) * forward +
    Math.cos(yaw) * side
  ) * speed;

  camera.position.z += (
    -Math.cos(yaw) * forward -
    Math.sin(yaw) * side
  ) * speed;

  camera.position.x = THREE.MathUtils.clamp(
    camera.position.x,
    -245,
    245
  );

  camera.position.z = THREE.MathUtils.clamp(
    camera.position.z,
    -245,
    245
  );

  camera.position.y =
    getHeight(
      camera.position.x,
      camera.position.z
    ) + 1.7;

  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  // Clouds move slowly
  for (const cloud of cloudGroup.children) {
    cloud.position.x +=
      cloud.userData.speed * delta;

    if (cloud.position.x > 330) {
      cloud.position.x = -330;
    }
  }

  renderer.render(scene, camera);
}

animate();

// ==========================================
// RESIZE
// ==========================================

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
});
