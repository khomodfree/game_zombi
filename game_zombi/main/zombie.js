export function createZombie(THREE) {
  const zombie = new THREE.Group();

  const makeMat = color =>
    new THREE.MeshStandardMaterial({
      color,
      flatShading: true,
      roughness: 0.85
    });

  const greenMat = makeMat(0x6cc04a);
  const darkGreen = makeMat(0x4a9a33);
  const blueMat = makeMat(0x2c5f8f);
  const brownMat = makeMat(0x6b4226);
  const orangeMat = makeMat(0xd9731f);
  const redMat = makeMat(0xb8242c);
  const whiteMat = makeMat(0xf1eee4);
  const blackMat = makeMat(0x151515);

  function add(geo, mat, x, y, z, parent = zombie) {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  // ĐẦU
  const head = add(
    new THREE.DodecahedronGeometry(1.1),
    greenMat, 0, 4.6, 0
  );
  head.scale.set(1, 1.05, 0.95);

  add(new THREE.BoxGeometry(0.3, 0.6, 0.5), greenMat, 1.15, 4.5, 0);
  add(new THREE.BoxGeometry(0.3, 0.6, 0.5), greenMat, -1.15, 4.5, 0);

  const scar = add(
    new THREE.BoxGeometry(0.6, 0.15, 0.6),
    redMat, 0.5, 5.5, 0.4
  );
  scar.rotation.z = -0.5;

  add(new THREE.SphereGeometry(0.28, 12, 12), whiteMat, -0.45, 4.85, 1);
  add(new THREE.SphereGeometry(0.28, 12, 12), whiteMat, 0.45, 4.85, 1);

  add(new THREE.BoxGeometry(0.12, 0.12, 0.1), blackMat, -0.45, 4.85, 1.27);
  add(new THREE.BoxGeometry(0.12, 0.12, 0.1), blackMat, 0.45, 4.85, 1.27);

  add(new THREE.BoxGeometry(0.2, 0.3, 0.2), darkGreen, 0, 4.4, 1.05);
  add(new THREE.BoxGeometry(0.7, 0.3, 0.2), redMat, 0, 3.9, 0.98);
  add(new THREE.BoxGeometry(0.6, 0.4, 0.6), darkGreen, 0, 3.55, 0);

  // THÂN
  add(new THREE.BoxGeometry(1.6, 1.4, 0.9), blueMat, 0, 2.8, 0);

  const blood = add(
    new THREE.BoxGeometry(0.5, 0.2, 0.05),
    redMat, 0.3, 2.9, 0.48
  );
  blood.rotation.z = 0.3;

  add(new THREE.BoxGeometry(1.5, 0.8, 0.85), brownMat, 0, 1.7, 0);

  // TAY
  function makeArm(x) {
    const arm = new THREE.Group();
    arm.position.set(x, 3, 0);
    zombie.add(arm);

    add(new THREE.BoxGeometry(0.5, 0.5, 1.8), greenMat, 0, 0, 0.9, arm);
    add(new THREE.BoxGeometry(0.6, 0.45, 0.5), greenMat, 0, 0, 2.05, arm);

    for (const fx of [-0.2, 0, 0.2]) {
      add(new THREE.BoxGeometry(0.12, 0.12, 0.5), darkGreen, fx, -0.05, 2.5, arm);
    }

    return arm;
  }

  const armL = makeArm(-1);
  const armR = makeArm(1);

  // CHÂN
  function makeLeg(x) {
    const leg = new THREE.Group();
    leg.position.set(x, 1.3, 0);
    zombie.add(leg);

    add(new THREE.BoxGeometry(0.6, 1.3, 0.6), brownMat, 0, -0.65, 0, leg);
    add(new THREE.BoxGeometry(0.7, 0.4, 0.9), orangeMat, 0, -1.5, 0.1, leg);

    return leg;
  }

  const legL = makeLeg(-0.4);
  const legR = makeLeg(0.4);

  zombie.userData = {
    armL, armR, legL, legR,
    t: Math.random() * 10
  };

  return zombie;
}

export function updateZombieAnim(zombie, dt) {
  const u = zombie.userData;
  if (!u) return;

  u.t += dt * 4;

  u.legL.rotation.x = Math.sin(u.t) * 0.35;
  u.legR.rotation.x = -Math.sin(u.t) * 0.35;

  u.armL.rotation.x = -0.1 + Math.sin(u.t) * 0.05;
  u.armR.rotation.x = -0.1 - Math.sin(u.t) * 0.05;
}
