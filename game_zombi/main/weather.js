// ===== MẶT TRỜI (không dùng ảnh) =====
const sunGroup = new THREE.Group();
scene.add(sunGroup);

// Lõi mặt trời: cầu cam vàng
const sunCore = new THREE.Mesh(
  new THREE.SphereGeometry(6, 32, 32),
  new THREE.MeshBasicMaterial({ color: 0xffa020, fog: false })
);
sunGroup.add(sunCore);

// Quầng sáng bao quanh: cầu lớn, trong suốt
const sunGlow = new THREE.Mesh(
  new THREE.SphereGeometry(9, 32, 32),
  new THREE.MeshBasicMaterial({
    color: 0xffc040,
    transparent: true,
    opacity: 0.35,
    depthWrite: false,
    fog: false
  })
);
sunGroup.add(sunGlow);

// Vị trí: cao trên bầu trời, lệch một chút để giống mặt trời thật
const SUN_POS = new THREE.Vector3(80, 120, -80);
sunGroup.position.copy(SUN_POS);

// Gọi hàm này trong vòng lặp animate, sau khi camera đã cập nhật
function updateSun(camera) {
  // Mặt trời luôn nằm ở vị trí cố định trên trời, không đi theo camera
  // nên khi xoay cam nó vẫn ở trên cao, chỉ đổi hướng nhìn trên màn hình
  sunGroup.position.copy(SUN_POS);
  sunGroup.lookAt(camera.position);
}
