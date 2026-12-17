
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

// ==========================================
// DEAD ZONE - ZOMBIE
// ==========================================

export function createZombie() {
  const zombie = new THREE.Group();

  const material = (color) => new THREE.MeshStandardMaterial({
    color,
    flatShading: true,
    roughness: 1
  });

  const skin = material(0x668c48);
  const darkSkin = material(0x405c32);
  const shirt = material(0x454b43);
  const pants = material(0x30352f);
  const eyes = material(0x171b13);
  const mouth = material(0x241d18);
  const teeth = material(0xb7b49b);

  function part(geometry, mat, x, y, z, parent = zombie) {
    const mesh = new THREE.Mesh(geometry, mat);
    mesh.position.set(x, y, z);
    parent.add(mesh);
    return mesh;
  }

  // THÂN
  part(new THREE.BoxGeometry(0.65, 0.85, 0.38), shirt, 0, 1.15, 0);

  // BỤNG
  part(new THREE.BoxGeometry(0.58, 0.25, 0.4), darkSkin, 0, 0.85, 0);

  // ĐẦU
  const head = new THREE.Group();
  head.position.set(0, 1.85, 0);
  zombie.add(head);

  part(new THREE.BoxGeometry(0.48, 0.55, 0.43), skin, 0, 0, 0, head);

  // TÓC
  part(new THREE.BoxGeometry(0.5, 0.12, 0.45), darkSkin, 0, 0.29, 0, head);

  // MẮT - MẶT TRƯỚC LÀ -Z
  part(new THREE.BoxGeometry(0.09, 0.07, 0.025), eyes, -0.12, 0.08, -0.22, head);
  part(new THREE.BoxGeometry(0.09, 0.07, 0.025), eyes, 0.12, 0.08, -0.22, head);

  // MIỆNG
  part(new THREE.BoxGeometry(0.2, 0.07, 0.025), mouth, 0, -0.15, -0.225, head);
  part(new THREE.BoxGeometry(0.14, 0.025, 0.03), teeth, 0, -0.13, -0.245, head);

  // CÁNH TAY
  const leftArm = new THREE.Group();
  leftArm.position.set(-0.4, 1.45, 0);
  zombie.add(leftArm);
  part(new THREE.BoxGeometry(0.19, 0.58, 0.2), skin, 0, -0.27, 0, leftArm);
  part(new THREE.BoxGeometry(0.18, 0.2, 0.19), darkSkin, 0, -0.58, 0, leftArm);

  const rightArm = new THREE.Group();
  rightArm.position.set(0.4, 1.45, 0);
  zombie.add(rightArm);
  part(new THREE.BoxGeometry(0.19, 0.58, 0.2), skin, 0, -0.27, 0, rightArm);
  part(new THREE.BoxGeometry(0.18, 0.2, 0.19), darkSkin, 0, -0.58, 0, rightArm);

  // CHÂN
  const leftLeg = new THREE.Group();
  leftLeg.position.set(-0.17, 0.7, 0);
  zombie.add(leftLeg);
  part(new THREE.BoxGeometry(0.23, 0.65, 0.27), pants, 0, -0.3, 0, leftLeg);
  part(new THREE.BoxGeometry(0.25, 0.16, 0.36), darkSkin, 0, -0.65, -0.04, leftLeg);

  const rightLeg = new THREE.Group();
  rightLeg.position.set(0.17, 0.7, 0);
  zombie.add(rightLeg);
  part(new THREE.BoxGeometry(0.23, 0.65, 0.27), pants, 0, -0.3, 0, rightLeg);
  part(new THREE.BoxGeometry(0.25, 0.16, 0.36), darkSkin, 0, -0.65, -0.04, rightLeg);

  // LƯU BỘ PHẬN ĐỂ ANIMATION
  zombie.userData.parts = {
    head,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg
  };

  zombie.userData.animTime = Math.random() * 10;

  return zombie;
}

// ==========================================
// ZOMBIE ANIMATION
// ==========================================

export function updateZombieAnim(zombie, delta) {
  if (!zombie || !zombie.userData.parts) return;

  const p = zombie.userData.parts;

  zombie.userData.animTime += delta * 5;

  const t = zombie.userData.animTime;
  const swing = Math.sin(t) * 0.45;

  p.leftArm.rotation.x = -0.7 + swing;
  p.rightArm.rotation.x = -0.7 - swing;

  p.leftLeg.rotation.x = swing;
  p.rightLeg.rotation.x = -swing;

  p.head.rotation.x = Math.sin(t * 0.5) * 0.06;
}
