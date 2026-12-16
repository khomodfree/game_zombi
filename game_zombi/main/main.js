import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';
import { createWeather } from './thoitiet.js';
import { createZombie, updateZombieAnim } from './zombie.js';

// ==========================================
// DEAD ZONE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x87b8d5);
scene.fog = new THREE.Fog(0x87b8d5, 120, 420);

const camera = new THREE.PerspectiveCamera(
  75, window.innerWidth / window.innerHeight, 0.1, 800
);
camera.rotation.order = "YXZ";

let renderer;

try {
  renderer = new THREE.WebGLRenderer({
    antialias: false,
    powerPreference: "low-power"
  });
} catch (error) {
  document.body.innerHTML =
    '<div style="color:white;background:#222;padding:20px">Không thể khởi tạo WebGL. Hãy thử tải lại trang hoặc kiểm tra trình duyệt.</div>';
  throw error;
}

renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.shadowMap.enabled = false;
renderer.domElement.id = "game-canvas";
renderer.domElement.style.position = "fixed";
renderer.domElement.style.inset = "0";
renderer.domElement.style.zIndex = "0";
document.body.prepend(renderer.domElement);

// HỆ THỐNG THỜI TIẾT
const weather = createWeather(THREE, scene);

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

const MAP_SIZE = 500;
const SEGMENTS = 150;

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

  h += Math.sin(x * 0.018) * 1.5;
  h += Math.cos(z * 0.016) * 1.5;
  h += Math.sin((x + z) * 0.012) * 1.2;

  for (const [hx, hz, height, size] of hills) {
    const t = Math.hypot(x - hx, z - hz) / size;

    if (t < 2.2) {
      h += height * Math.pow(Math.max(0, 1 - t / 2.2), 1.7);
    }
  }

  const edge = Math.max(Math.abs(x), Math.abs(z));

  if (edge > 185) {
    const t = THREE.MathUtils.clamp((edge - 185) / 65, 0, 1);
    h += t * 55;
    h += Math.sin(x * 0.045) * t * 9;
    h += Math.cos(z * 0.04) * t * 8;
  }

  return h;
}

const terrainGeometry = new THREE.PlaneGeometry(
  MAP_SIZE, MAP_SIZE, SEGMENTS, SEGMENTS
);

const terrainPositions = terrainGeometry.attributes.position;

for (let i = 0; i < terrainPositions.count; i++) {
  const x = terrainPositions.getX(i);
  const z = -terrainPositions.getY(i);

  terrainPositions.setZ(i, getHeight(x, z));
}

terrainGeometry.computeVertexNormals();

const terrain = new THREE.Mesh(
  terrainGeometry,
  new THREE.MeshLambertMaterial({
    color: 0x779b55,
    flatShading: true,
    side: THREE.DoubleSide
  })
);

terrain.rotation.x = -Math.PI / 2;
scene.add(terrain);

// ==========================================
// TREES (CÓ HITBOX)
// ==========================================

const treeGroup = new THREE.Group();
scene.add(treeGroup);

const trunkGeometry = new THREE.CylinderGeometry(0.35, 0.55, 3, 5);
const trunkMaterial = new THREE.MeshLambertMaterial({
  color: 0x725039,
  flatShading: true
});

const leafGeometry = new THREE.ConeGeometry(2.8, 5, 5);

const leafMaterials = [
  new THREE.MeshLambertMaterial({ color: 0x315b35, flatShading: true }),
  new THREE.MeshLambertMaterial({ color: 0x426d3c, flatShading: true }),
  new THREE.MeshLambertMaterial({ color: 0x547d43, flatShading: true })
];

const treeHitboxes = [];

function createTree(x, z, seed) {
  const tree = new THREE.Group();
  const scale = 0.8 + random(seed) * 0.6;
  tree.scale.setScalar(scale);

  const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
  trunk.position.y = 1.5;
  tree.add(trunk);

  for (let i = 0; i < 3; i++) {
    const leaves = new THREE.Mesh(
      leafGeometry,
      leafMaterials[Math.floor(random(seed + i * 13) * leafMaterials.length)]
    );

    leaves.position.y = 3.2 + i * 1.5;
    leaves.scale.set(1 - i * 0.12, 1, 1 - i * 0.12);
    tree.add(leaves);
  }

  tree.position.set(x, getHeight(x, z), z);
  tree.rotation.y = random(seed + 100) * Math.PI * 2;
  treeGroup.add(tree);

  const hitRadius = 0.55 * scale;
  treeHitboxes.push({ x, z, radius: hitRadius });
}

let treeCount = 0;

for (let x = -230; x <= 230 && treeCount < 420; x += 12) {
  for (let z = -230; z <= 230 && treeCount < 420; z += 12) {
    const seed = x * 17 + z * 31;

    if (Math.hypot(x, z) < 65) continue;
    if (random(seed) > 0.38) continue;
    if (getHeight(x, z) > 48) continue;

    createTree(
      x + random(seed + 1) * 5,
      z + random(seed + 2) * 5,
      seed
    );

    treeCount++;
  }
}

// ==========================================
// PLAYER
// ==========================================

camera.position.set(0, getHeight(0, 0) + 1.7, 0);

let yaw = 0;
let pitch = -0.12;
let jumpHeight = 0;
let jumpVelocity = 0;
let grounded = true;
let crouching = false;
let running = false;
let stamina = 100;
let hasKnife = false;

const PLAYER_RADIUS = 0.38;

const keys = {};

addEventListener("keydown", e => {
  keys[e.code] = true;

  if (e.code === "Space") jump();
  if (e.code === "KeyC") toggleCrouch();
});

addEventListener("keyup", e => {
  keys[e.code] = false;
});

// ==========================================
// UI
// ==========================================

const getElement = id => {
  const element = document.getElementById(id);

  if (!element) {
    console.warn("Thiếu phần tử HTML:", id);
  }

  return element;
};

const staminaFill = getElement("stamina-fill");
const staminaText = getElement("staminaText");
const knifeStatus = getElement("knife-status");
const toastElement = getElement("toast");
const crosshair = getElement("crosshair");

let toastTimer;

function showToast(message) {
  if (!toastElement) return;

  toastElement.textContent = message;
  toastElement.style.opacity = "1";

  clearTimeout(toastTimer);

  toastTimer = setTimeout(() => {
    toastElement.style.opacity = "0";
  }, 1600);
}

function updateStaminaUI() {
  if (staminaFill) {
    staminaFill.style.width = stamina + "%";
    staminaFill.style.background =
      stamina < 25 ? "#e45b4f" : "#65d58a";
  }

  if (staminaText) {
    staminaText.textContent = Math.round(stamina) + "%";
  }
}

function updateKnifeUI() {
  if (knifeStatus) {
    knifeStatus.textContent = hasKnife
      ? "🔪 Đã có dao"
      : "🔪 Chưa có dao";
  }
}

// ==========================================
// JOYSTICK
// ==========================================

const joystick = getElement("joystick");
const stick = getElement("stick");

let moveX = 0;
let moveY = 0;
let joyId = null;

function updateJoystick(e) {
  if (!joystick || !stick) return;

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

if (joystick) {
  joystick.addEventListener("pointerdown", e => {
    e.preventDefault();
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

    if (stick) stick.style.transform = "translate(0,0)";
  }

  joystick.addEventListener("pointerup", resetJoystick);
  joystick.addEventListener("pointercancel", resetJoystick);
}

// ==========================================
// CAMERA LOOK
// ==========================================

let lookId = null;
let lastX = 0;
let lastY = 0;
let isPointerLocked = false;

renderer.domElement.addEventListener("click", () => {
  if (!isPointerLocked && document.pointerLockElement !== renderer.domElement) {
    renderer.domElement.requestPointerLock?.();
  }
});

document.addEventListener("pointerlockchange", () => {
  isPointerLocked = document.pointerLockElement === renderer.domElement;
});

document.addEventListener("mousemove", e => {
  if (!isPointerLocked) return;

  yaw -= e.movementX * 0.0022;
  pitch -= e.movementY * 0.0022;
  pitch = THREE.MathUtils.clamp(pitch, -1.4, 1.4);
});

renderer.domElement.addEventListener("pointerdown", e => {
  if (e.pointerType === "mouse") {
    if (!isPointerLocked && e.button === 0) {
      lookId = e.pointerId;
      lastX = e.clientX;
      lastY = e.clientY;
    }
    return;
  }

  if (e.pointerType !== "mouse") {
    lookId = e.pointerId;
    lastX = e.clientX;
    lastY = e.clientY;
  }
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

// ==========================================
// MOVEMENT BUTTONS
// ==========================================

function jump() {
  if (!grounded) return;

  grounded = false;
  jumpVelocity = 7.5;
}

function toggleCrouch() {
  crouching = !crouching;

  const button = getElement("crouchBtn");

  if (button) {
    button.textContent = crouching ? "ĐỨNG" : "NGỒI";
  }
}

const jumpBtn = getElement("jumpBtn");

if (jumpBtn) {
  jumpBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    jump();
  });
}

const runBtn = getElement("runBtn");

if (runBtn) {
  runBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    running = true;
    runBtn.textContent = "ĐANG CHẠY";
  });

  function stopRunning() {
    running = false;
    runBtn.textContent = "CHẠY";
  }

  runBtn.addEventListener("pointerup", stopRunning);
  runBtn.addEventListener("pointercancel", stopRunning);
  runBtn.addEventListener("lostpointercapture", stopRunning);
}

const crouchBtn = getElement("crouchBtn");

if (crouchBtn) {
  crouchBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    toggleCrouch();
  });
}

// ==========================================
// FULLSCREEN
// ==========================================

const fullscreenBtn = getElement("fullscreen");

if (fullscreenBtn) {
  fullscreenBtn.addEventListener("click", async () => {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();

        if (screen.orientation?.lock) {
          screen.orientation.lock("landscape").catch(() => {});
        }

        showToast("Đã bật toàn màn hình");
      } else {
        await document.exitFullscreen();
      }
    } catch (error) {
      showToast("Không thể bật fullscreen trên trình duyệt này");
    }
  });
}

// ==========================================
// ITEMS
// ==========================================

const items = [];
const itemGroup = new THREE.Group();
scene.add(itemGroup);

function createItem(name, x, z, color, type) {
  const group = new THREE.Group();

  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.55, 0.65),
    new THREE.MeshLambertMaterial({ color, flatShading: true })
  );

  body.position.y = 0.4;
  group.add(body);

  if (type === "knife") {
    const blade = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 0.75, 0.16),
      new THREE.MeshLambertMaterial({ color: 0xcbd2d4 })
    );

    blade.position.set(0, 1, 0);
    group.add(blade);

    const handle = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.35, 0.22),
      new THREE.MeshLambertMaterial({ color: 0x493323 })
    );

    handle.position.set(0, 0.45, 0);
    group.add(handle);
  }

  group.position.set(x, getHeight(x, z), z);
  group.userData.item = { name, type, collected: false };

  itemGroup.add(group);
  items.push(group);
}

createItem("Dao", 2, -5, 0x9ca5a8, "knife");
createItem("Đồ hộp", -4, -7, 0xc68b3d, "food");
createItem("Điện thoại", 4, -9, 0x20252c, "phone");

// ==========================================
// TARGET / ACTION
// ==========================================

const raycaster = new THREE.Raycaster();
raycaster.far = 4;

const center = new THREE.Vector2(0, 0);

function getTarget() {
  raycaster.setFromCamera(center, camera);

  const hits = raycaster.intersectObjects(itemGroup.children, true);

  for (const hit of hits) {
    let object = hit.object;

    while (object && !object.userData.item) {
      object = object.parent;
    }

    if (object && !object.userData.item.collected) {
      return object;
    }
  }

  return null;
}

function collectItem(item) {
  const data = item.userData.item;
  if (!data || data.collected) return;

  data.collected = true;
  itemGroup.remove(item);

  if (data.type === "knife") {
    hasKnife = true;
    updateKnifeUI();
    showToast("Đã nhặt được dao!");
  } else {
    showToast("Đã nhặt: " + data.name);
  }
}

function performAction() {
  // Ưu tiên đánh zombie nếu đang đứng đối diện
  const zombieTarget = getZombieTarget();

  if (zombieTarget) {
    if (!hasKnife) {
      showToast("Cần có dao để đánh zombie!");
      return;
    }

    zombieTarget.hp--;

    if (zombieTarget.hp <= 0) {
      killZombie(zombieTarget);
      showToast("Đã hạ zombie!");
    } else {
      showToast("Đánh trúng zombie!");
    }
    return;
  }

  const target = getTarget();

  if (target) {
    collectItem(target);
  } else {
    showToast("Không có gì để nhặt!");
  }
}

const actionBtn = getElement("actionBtn");

if (actionBtn) {
  actionBtn.addEventListener("pointerdown", e => {
    e.preventDefault();
    performAction();
  });
}

addEventListener("keydown", e => {
  if (e.code === "KeyE") performAction();
});

// ==========================================
// VA CHẠM CÂY
// ==========================================

function resolveTreeCollisions(x, z) {
  let resolvedX = x;
  let resolvedZ = z;

  for (let i = 0; i < treeHitboxes.length; i++) {
    const tree = treeHitboxes[i];
    const dx = resolvedX - tree.x;
    const dz = resolvedZ - tree.z;
    const minDist = PLAYER_RADIUS + tree.radius;

    if (Math.abs(dx) > minDist || Math.abs(dz) > minDist) continue;

    const dist = Math.hypot(dx, dz);

    if (dist < minDist) {
      if (dist > 0.0001) {
        const push = (minDist - dist) / dist;
        resolvedX += dx * push;
        resolvedZ += dz * push;
      } else {
        resolvedX += minDist;
      }
    }
  }

  return [resolvedX, resolvedZ];
}

// ==========================================
// ZOMBIES
// ==========================================

const ZOMBIE_COUNT = 8;
const ZOMBIE_SCALE = 0.45;        // chỉnh to/nhỏ zombie
const ZOMBIE_SPEED = 2.2;         // tốc độ đuổi theo
const ZOMBIE_CHASE_RANGE = 45;    // thấy người chơi trong phạm vi này thì đuổi
const ZOMBIE_ATTACK_RANGE = 1.4;  // khoảng cách cắn
const ZOMBIE_ATTACK_COOLDOWN = 1.2;
const ZOMBIE_DAMAGE = 12;         // trừ thể lực mỗi lần cắn
const ZOMBIE_HP = 3;
const ZOMBIE_RESPAWN_DELAY = 8000; // ms

const zombies = [];
const zombieGroup = new THREE.Group();
scene.add(zombieGroup);

function findZombieSpawn() {
  for (let tries = 0; tries < 30; tries++) {
    const x = (Math.random() * 2 - 1) * 200;
    const z = (Math.random() * 2 - 1) * 200;

    const dist = Math.hypot(x - camera.position.x, z - camera.position.z);
    if (dist < 35) continue;
    if (getHeight(x, z) > 48) continue;

    return { x, z };
  }

  return { x: 60, z: 60 };
}

function spawnZombie() {
  const { x, z } = findZombieSpawn();

  const mesh = createZombie(THREE);
  mesh.scale.setScalar(ZOMBIE_SCALE);
  mesh.position.set(x, getHeight(x, z), z);
  zombieGroup.add(mesh);

  zombies.push({
    mesh,
    hp: ZOMBIE_HP,
    attackCooldown: 0
  });
}

function killZombie(zombie) {
  const index = zombies.indexOf(zombie);
  if (index !== -1) zombies.splice(index, 1);

  zombieGroup.remove(zombie.mesh);

  // Hồi sinh zombie mới sau một lúc để map không trống
  setTimeout(spawnZombie, ZOMBIE_RESPAWN_DELAY);
}

// Tìm zombie đang đứng trước mặt người chơi (trong tầm đánh)
function getZombieTarget() {
  const forward = new THREE.Vector3();
  camera.getWorldDirection(forward);

  let best = null;
  let bestDist = 3;

  for (const z of zombies) {
    const dist = camera.position.distanceTo(z.mesh.position);
    if (dist > bestDist) continue;

    const toZombie = new THREE.Vector3()
      .subVectors(z.mesh.position, camera.position)
      .normalize();

    if (toZombie.dot(forward) > 0.6) {
      best = z;
      bestDist = dist;
    }
  }

  return best;
}

function updateZombies(delta) {
  for (const z of zombies) {
    const mesh = z.mesh;

    const dx = camera.position.x - mesh.position.x;
    const dz = camera.position.z - mesh.position.z;
    const dist = Math.hypot(dx, dz);

    // Đuổi theo người chơi
    if (dist < ZOMBIE_CHASE_RANGE && dist > ZOMBIE_ATTACK_RANGE * 0.8) {
      const step = Math.min(ZOMBIE_SPEED * delta, dist);

      let nx = mesh.position.x + (dx / dist) * step;
      let nz = mesh.position.z + (dz / dist) * step;

      [nx, nz] = resolveTreeCollisions(nx, nz);

      mesh.position.x = nx;
      mesh.position.z = nz;
      mesh.position.y = getHeight(nx, nz);

      mesh.lookAt(camera.position.x, mesh.position.y, camera.position.z);
      updateZombieAnim(mesh, delta);
    }

    // Cắn người chơi
    z.attackCooldown -= delta;

    if (dist < ZOMBIE_ATTACK_RANGE && z.attackCooldown <= 0) {
      z.attackCooldown = ZOMBIE_ATTACK_COOLDOWN;
      stamina = Math.max(0, stamina - ZOMBIE_DAMAGE);
      showToast("Zombie tấn công! -" + ZOMBIE_DAMAGE + " thể lực");
    }
  }
}

// Spawn số lượng ban đầu
for (let i = 0; i < ZOMBIE_COUNT; i++) {
  spawnZombie();
}

// ==========================================
// GAME LOOP
// ==========================================

const clock = new THREE.Clock();

function animate() {
  requestAnimationFrame(animate);

  const delta = Math.min(clock.getDelta(), 0.05);

  // CẬP NHẬT THỜI TIẾT
  weather.update(delta, camera);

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

  const moving = length > 0.05;
  const wantsRun = running || keys.ShiftLeft || keys.ShiftRight;
  const canRun = wantsRun && moving && stamina > 0.5 && !crouching;

  let playerSpeed = 6;

  if (crouching) {
    playerSpeed = 2.7;
  } else if (canRun) {
    playerSpeed = 10;
    stamina = Math.max(0, stamina - 23 * delta);
  } else {
    stamina = Math.min(100, stamina + 15 * delta);
  }

  const speed = playerSpeed * delta;

  let nextX = camera.position.x + (
    -Math.sin(yaw) * forward +
    Math.cos(yaw) * side
  ) * speed;

  let nextZ = camera.position.z + (
    -Math.cos(yaw) * forward -
    Math.sin(yaw) * side
  ) * speed;

  nextX = THREE.MathUtils.clamp(nextX, -245, 245);
  nextZ = THREE.MathUtils.clamp(nextZ, -245, 245);

  [nextX, nextZ] = resolveTreeCollisions(nextX, nextZ);

  camera.position.x = nextX;
  camera.position.z = nextZ;

  if (!grounded) {
    jumpVelocity -= 19 * delta;
    jumpHeight += jumpVelocity * delta;

    if (jumpHeight <= 0) {
      jumpHeight = 0;
      jumpVelocity = 0;
      grounded = true;
    }
  }

  const eyeHeight = crouching ? 1.05 : 1.7;

  camera.position.y =
    getHeight(camera.position.x, camera.position.z) +
    eyeHeight +
    jumpHeight;

  camera.rotation.y = yaw;
  camera.rotation.x = pitch;

  const target = getTarget();

  if (crosshair) {
    crosshair.style.color = target ? "#72ff9a" : "white";
  }

  const time = clock.elapsedTime;

  for (const item of itemGroup.children) {
    item.position.y =
      getHeight(item.position.x, item.position.z) +
      Math.sin(time * 2 + item.position.x) * 0.12;

    item.rotation.y += delta * 0.5;
  }

  // CẬP NHẬT ZOMBIE
  updateZombies(delta);

  updateStaminaUI();
  renderer.render(scene, camera);
}

animate();

// ==========================================
// RESIZE
// ==========================================

addEventListener("resize", () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

renderer.domElement.addEventListener("webglcontextlost", e => {
  e.preventDefault();
  showToast("WebGL bị gián đoạn. Hãy tải lại game.");
});
