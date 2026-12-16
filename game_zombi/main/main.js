import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// SCENE
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87958f);
scene.fog = new THREE.Fog(0x87958f, 45, 110);

// CAMERA
const camera = new THREE.PerspectiveCamera(
  75,
  innerWidth / innerHeight,
  0.1,
  200
);

camera.position.set(0, 1.7, 0);

// RENDERER
const renderer = new THREE.WebGLRenderer({
  antialias: false,
  powerPreference: "low-power"
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.25));
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.body.appendChild(renderer.domElement);

// LIGHT
scene.add(
  new THREE.HemisphereLight(0xffffff, 0x66705e, 2)
);

// GROUND MATERIAL
const groundMaterial = new THREE.MeshBasicMaterial({
  color: 0x777777
});

// LOAD GRASS
const loader = new THREE.TextureLoader();

loader.load(
  new URL("../texture/co.jpg", import.meta.url).href,
  texture => {
    texture.colorSpace = THREE.SRGBColorSpace;

    // Kéo giãn texture phủ toàn bộ mặt đất
    texture.wrapS = THREE.ClampToEdgeWrapping;
    texture.wrapT = THREE.ClampToEdgeWrapping;
    texture.repeat.set(1, 1);

    texture.generateMipmaps = true;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.anisotropy =
      renderer.capabilities.getMaxAnisotropy();

    groundMaterial.map = texture;
    groundMaterial.color.set(0xffffff);
    groundMaterial.needsUpdate = true;
  },
  undefined,
  () => console.error("Không tải được texture cỏ")
);

// GROUND
const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(100, 100),
  groundMaterial
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);

// KEYBOARD
const keys = {};

addEventListener("keydown", e => {
  keys[e.code] = true;
});

addEventListener("keyup", e => {
  keys[e.code] = false;
});

// JOYSTICK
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

// CAMERA LOOK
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

  pitch = THREE.MathUtils.clamp(pitch, -1.4, 1.4);

  lastX = e.clientX;
  lastY = e.clientY;
});

function stopLook(e) {
  if (e.pointerId === lookId) lookId = null;
}

renderer.domElement.addEventListener("pointerup", stopLook);
renderer.domElement.addEventListener("pointercancel", stopLook);

// GAME LOOP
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
    camera.position.x, -49, 49
  );

  camera.position.z = THREE.MathUtils.clamp(
    camera.position.z, -49, 49
  );

  camera.rotation.order = "YXZ";
  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  renderer.render(scene, camera);
}

animate();

// RESIZE
addEventListener("resize", () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
