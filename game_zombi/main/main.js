import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ===================================
// TERRAIN GENERATION
// ===================================

const MAP_SIZE = 500;
const SEGMENTS = 220;

const hills = [
  [65, 35, 24, 34],
  [-75, 55, 30, 40],
  [115, -90, 35, 44],
  [-120, -100, 27, 38],
  [25, 145, 26, 40],
  [-45, -165, 36, 45],
  [160, 100, 30, 42],
  [-170, 140, 32, 42],
  [0, -110, 23, 34],
  [175, -80, 28, 38],
  [-180, -160, 35, 45]
];

function getHeight(x, z) {
  let h = 0;

  // Đồng bằng
  h += Math.sin(x * 0.012) * 0.4;
  h += Math.cos(z * 0.014) * 0.4;

  // Đồi lớn
  for (const [hx, hz, height, size] of hills) {
    const dx = x - hx;
    const dz = z - hz;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (distance < size * 2.2) {
      const t = distance / size;
      h += height * Math.exp(-t * t * 1.5);
    }
  }

  // Núi bao quanh bản đồ
  const edge = Math.max(Math.abs(x), Math.abs(z));

  if (edge > 175) {
    const t = THREE.MathUtils.clamp(
      (edge - 175) / 45,
      0,
      1
    );

    h += t * 35;
    h += Math.sin(x * 0.035) * t * 7;
    h += Math.cos(z * 0.04) * t * 7;
  }

  // Gợn địa hình tự nhiên
  h += Math.sin(x * 0.045 + z * 0.025) * 0.8;
  h += Math.cos(z * 0.04 - x * 0.02) * 0.8;

  return h;
}

// ===================================
// SCENE
// ===================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x87958f);
scene.fog = new THREE.Fog(0x87958f, 100, 380);

// ===================================
// CAMERA
// ===================================

const camera = new THREE.PerspectiveCamera(
  75,
  innerWidth / innerHeight,
  0.1,
  700
);

camera.position.set(
  0,
  getHeight(0, 0) + 1.7,
  0
);

// ===================================
// RENDERER
// ===================================

const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;

document.body.appendChild(renderer.domElement);

// ===================================
// LIGHT
// ===================================

scene.add(
  new THREE.HemisphereLight(
    0xffffff,
    0x66705e,
    2
  )
);

// ===================================
// GROUND MATERIAL
// ===================================

const groundMaterial = new THREE.MeshBasicMaterial({
  color: 0xffffff
});

// LOAD GRASS
const loader = new THREE.TextureLoader();

loader.load(
  new URL("../texture/co.jpg", import.meta.url).href,

  texture => {
    texture.colorSpace = THREE.SRGBColorSpace;

    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);

    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;

    texture.anisotropy =
      renderer.capabilities.getMaxAnisotropy();

    groundMaterial.map = texture;
    groundMaterial.needsUpdate = true;
  },

  undefined,

  () => console.error("Không tải được texture cỏ")
);

// ===================================
// TERRAIN MESH
// ===================================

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

const ground = new THREE.Mesh(
  terrainGeometry,
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
scene.add(ground);

// ===================================
// KEYBOARD
// ===================================

const keys = {};

addEventListener("keydown", e => {
  keys[e.code] = true;
});

addEventListener("keyup", e => {
  keys[e.code] = false;
});

// ===================================
// JOYSTICK
// ===================================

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

  stick.style.transform =
    `translate(${x}px, ${y}px)`;
}

joystick.addEventListener("pointerdown", e => {
  joyId = e.pointerId;
  joystick.setPointerCapture(joyId);
  updateJoystick(e);
});

joystick.addEventListener("pointermove", e => {
  if (e.pointerId === joyId) {
    updateJoystick(e);
  }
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

// ===================================
// CAMERA LOOK
// ===================================

let yaw = 0;
let pitch = -0.12;

let lookId = null;
let lastX = 0;
let lastY = 0;

renderer.domElement.addEventListener(
  "pointerdown",
  e => {
    if (e.pointerType === "mouse") return;

    lookId = e.pointerId;

    lastX = e.clientX;
    lastY = e.clientY;
  }
);

renderer.domElement.addEventListener(
  "pointermove",
  e => {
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
  }
);

function stopLook(e) {
  if (e.pointerId === lookId) {
    lookId = null;
  }
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// ===================================
// GAME LOOP
// ===================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(
    clock.getDelta(),
    0.05
  );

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

  // Camera follows terrain
  camera.position.y =
    getHeight(
      camera.position.x,
      camera.position.z
    ) + 1.7;

  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  renderer.render(scene, camera);
}

animate();

// ===================================
// RESIZE
// ===================================

addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;

  camera.updateProjectionMatrix();

  renderer.setSize(
    innerWidth,
    innerHeight
  );
});
