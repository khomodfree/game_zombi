import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

export function createZombie() {
  const zombie = new THREE.Group();

  const makeMat = (color) =>
    new THREE.MeshStandardMaterial({ color, flatShading: true, roughness: 0.85 });

  const greenMat  = makeMat(0x6cc04a);
  const darkGreen = makeMat(0x4a9a33);
  const blueMat   = makeMat(0x2c5f8f);
  const brownMat  = makeMat(0x6b4226);
  const orangeMat = makeMat(0xd9731f);
  const redMat    = makeMat(0xb8242c);
  const whiteMat  = makeMat(0xf1eee4);
  const blackMat  = makeMat(0x151515);

  // Hàm thêm một khối vào parent tại vị trí (x, y, z)
  function add(geo, mat, x, y, z, parent = zombie) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // ===== ĐẦU =====
  const head = add(new THREE.DodecahedronGeometry(1.1), greenMat, 0, 4.6, 0);
  head.scale.set(1, 1.05, 0.95);

  // Tai
  add(new THREE.BoxGeometry(0.3, 0.6, 0.5), greenMat, 1.15, 4.5, 0);
  add(new THREE.BoxGeometry(0.3, 0.6, 0.5), greenMat, -1.15, 4.5, 0);

  // Vết máu đỏ trên đầu
  const scar = add(new THREE.BoxGeometry(0.6, 0.15, 0.6), redMat, 0.5, 5.5, 0.4);
  scar.rotation.z = -0.5;

  // Mắt trắng + đồng tử đen
  add(new THREE.SphereGeometry(0.28, 12, 12), whiteMat, -0.45, 4.85, 1.0);
  add(new THREE.SphereGeometry(0.28, 12, 12), whiteMat,  0.45, 4.85, 1.0);
  add(new THREE.BoxGeometry(0.12, 0.12, 0.1), blackMat, -0.45, 4.85, 1.27);
  add(new THREE.BoxGeometry(0.12, 0.12, 0.1), blackMat,  0.45, 4.85, 1.27);

  // Mũi và miệng đỏ há ra
  add(new THREE.BoxGeometry(0.2, 0.3, 0.2), darkGreen, 0, 4.4, 1.05);
  add(new THREE.BoxGeometry(0.7, 0.3, 0.2), redMat, 0, 3.9, 0.98);

  // Cổ
  add(new THREE.BoxGeometry(0.6, 0.4, 0.6), darkGreen, 0, 3.55, 0);

  // ===== THÂN =====
  // Áo xanh
  add(new THREE.BoxGeometry(1.6, 1.4, 0.9), blueMat, 0, 2.8, 0);
  // Vết máu trên áo
  const bloodShirt = add(new THREE.BoxGeometry(0.5, 0.2, 0.05), redMat, 0.3, 2.9, 0.48);
  bloodShirt.rotation.z = 0.3;

  // Quần nâu (phần hông)
  add(new THREE.BoxGeometry(1.5, 0.8, 0.85), brownMat, 0, 1.7, 0);

  // ===== TAY (chìa về phía trước) =====
  const armL = new THREE.Group();
  armL.position.set(-1.0, 3.0, 0);
  zombie.add(armL);
  add(new THREE.BoxGeometry(0.5, 0.5, 1.8), greenMat, 0, 0, 0.9, armL);
  add(new THREE.BoxGeometry(0.6, 0.45, 0.5), greenMat, 0, 0, 2.05, armL);
  for (const fx of [-0.2, 0, 0.2]) {
    add(new THREE.BoxGeometry(0.12, 0.12, 0.5), darkGreen, fx, -0.05, 2.5, armL);
  }

  const armR = new THREE.Group();
  armR.position.set(1.0, 3.0, 0);
  zombie.add(armR);
  add(new THREE.BoxGeometry(0.5, 0.5, 1.8), greenMat, 0, 0, 0.9, armR);
  add(new THREE.BoxGeometry(0.6, 0.45, 0.5), greenMat, 0, 0, 2.05, armR);
  for (const fx of [-0.2, 0, 0.2]) {
    add(new THREE.BoxGeometry(0.12, 0.12, 0.5), darkGreen, fx, -0.05, 2.5, armR);
  }

  // ===== CHÂN =====
  function makeLeg(x) {
    const hip = new THREE.Group();
    hip.position.set(x, 1.3, 0);
    zombie.add(hip);
    add(new THREE.BoxGeometry(0.6, 1.3, 0.6), brownMat, 0, -0.65, 0, hip);
    add(new THREE.BoxGeometry(0.7, 0.4, 0.9), orangeMat, 0, -1.5, 0.1, hip);
    return hip;
  }
  const legL = makeLeg(-0.4);
  const legR = makeLeg(0.4);

  // Lưu lại để animate
  zombie.userData = { armL, armR, legL, legR, t: Math.random() * 10 };
  return zombie;
}

// Gọi trong vòng lặp animate để zombie đi lắc lư
export function updateZombieAnim(zombie, dt) {
  const u = zombie.userData;
  u.t += dt * 4;
  u.legL.rotation.x = Math.sin(u.t) * 0.35;
  u.legR.rotation.x = -Math.sin(u.t) * 0.35;
  u.armL.rotation.x = -0.1 + Math.sin(u.t) * 0.05;
  u.armR.rotation.x = -0.1 - Math.sin(u.t) * 0.05;
      }
