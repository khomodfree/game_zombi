export function createWeather(THREE, scene) {
  const ambient = new THREE.AmbientLight(0xffffff, 2.2);
const light = new THREE.DirectionalLight(0xffffff, 1.5);

  const light = new THREE.DirectionalLight(0xffffff, 1);
  light.position.set(50, 100, 50);
  scene.add(light);

  return {
    update() {}
  };
}
