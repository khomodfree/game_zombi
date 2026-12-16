
export function createWeather(THREE, scene) {
  // ==========================================
  // THỜI GIAN
  // ==========================================

  const DAY_LENGTH = 20 * 60;
  let elapsed = 0;

  // ==========================================
  // ÁNH SÁNG
  // ==========================================

  const ambient = new THREE.HemisphereLight(
    0xc5d9e8,
    0x526044,
    1.2
  );

  scene.add(ambient);

  const daylight = new THREE.DirectionalLight(
    0xffffff,
    1.1
  );

  daylight.position.set(-80, 150, -60);
  scene.add(daylight);

  // ==========================================
  // BẦU TRỜI
  // ==========================================

  const skyColor = new THREE.Color();
  const fogColor = new THREE.Color();

  const skySettings = [
    { hour: 0,  color: 0x101b35, light: 0.22 },
    { hour: 5,  color: 0x394c68, light: 0.35 },
    { hour: 7,  color: 0xc18d78, light: 0.7 },
    { hour: 9,  color: 0x83b4d2, light: 1.0 },
    { hour: 12, color: 0x87b8d5, light: 1.15 },
    { hour: 15, color: 0xb5a18e, light: 0.95 },
    { hour: 17, color: 0xc17c62, light: 0.65 },
    { hour: 19, color: 0x35445f, light: 0.35 },
    { hour: 21, color: 0x17233d, light: 0.23 },
    { hour: 24, color: 0x101b35, light: 0.22 }
  ];

  function getSky(hour) {
    for (let i = 0; i < skySettings.length - 1; i++) {
      const a = skySettings[i];
      const b = skySettings[i + 1];

      if (hour >= a.hour && hour <= b.hour) {
        const t = (hour - a.hour) / (b.hour - a.hour);

        return {
          color: new THREE.Color(a.color).lerp(
            new THREE.Color(b.color),
            t
          ),
          light: THREE.MathUtils.lerp(a.light, b.light, t)
        };
      }
    }

    return {
      color: new THREE.Color(0x87b8d5),
      light: 1
    };
  }

  // ==========================================
  // MÂY LOW-POLY
  // ==========================================

  const cloudGroup = new THREE.Group();
  scene.add(cloudGroup);

  const cloudGeometry = new THREE.IcosahedronGeometry(1, 0);

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xe5e9ed,
    flatShading: true
  });

  const clouds = [];

  function random(seed) {
    const value = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
    return value - Math.floor(value);
  }

  for (let i = 0; i < 18; i++) {
    const cloud = new THREE.Group();

    const count = 4 + Math.floor(random(i + 10) * 4);

    for (let j = 0; j < count; j++) {
      const part = new THREE.Mesh(
        cloudGeometry,
        cloudMaterial
      );

      part.position.set(
        (random(i * 20 + j + 1) - 0.5) * 9,
        random(i * 30 + j + 2) * 2,
        (random(i * 40 + j + 3) - 0.5) * 7
      );

      part.scale.set(
        3 + random(i + j + 4) * 2,
        1.5 + random(i + j + 5),
        2.5 + random(i + j + 6) * 2
      );

      cloud.add(part);
    }

    cloud.position.set(
      (random(i + 100) - 0.5) * 450,
      75 + random(i + 200) * 22,
      (random(i + 300) - 0.5) * 450
    );

    cloudGroup.add(cloud);

    clouds.push({
      object: cloud,
      speed: 0.8 + random(i + 400) * 0.6
    });
  }

  // ==========================================
  // MƯA
  // ==========================================

  const RAIN_COUNT = 350;

  const rainGeometry = new THREE.BufferGeometry();
  const rainPositions = new Float32Array(RAIN_COUNT * 3);

  for (let i = 0; i < RAIN_COUNT; i++) {
    rainPositions[i * 3] = (random(i + 500) - 0.5) * 35;
    rainPositions[i * 3 + 1] = random(i + 600) * 25;
    rainPositions[i * 3 + 2] = (random(i + 700) - 0.5) * 35;
  }

  rainGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(rainPositions, 3)
  );

  const rainMaterial = new THREE.PointsMaterial({
    color: 0xc7e2f2,
    size: 0.09,
    transparent: true,
    opacity: 0.7,
    sizeAttenuation: true
  });

  const rain = new THREE.Points(
    rainGeometry,
    rainMaterial
  );

  rain.visible = false;
  scene.add(rain);

  // ==========================================
  // CẬP NHẬT THỜI TIẾT
  // ==========================================

  function update(delta, camera) {
    elapsed += delta;

    const hour = (12 + (elapsed / DAY_LENGTH) * 24) % 24;

    // BẦU TRỜI VÀ ÁNH SÁNG

    const sky = getSky(hour);

    skyColor.copy(sky.color);
    fogColor.copy(sky.color);

    scene.background.copy(skyColor);
    scene.fog.color.copy(fogColor);

    ambient.intensity = sky.light;
    daylight.intensity = sky.light * 0.85;

    if (hour >= 17 && hour <= 19) {
      daylight.color.set(0xffc29a);
      ambient.color.set(0xffd0ad);
    } else if (hour >= 19 || hour < 5) {
      daylight.color.set(0x91a9d9);
      ambient.color.set(0x9aafd0);
    } else {
      daylight.color.set(0xffffff);
      ambient.color.set(0xc5d9e8);
    }

    // MÂY DI CHUYỂN

    for (const cloud of clouds) {
      cloud.object.position.x += cloud.speed * delta;

      if (cloud.object.position.x > 260) {
        cloud.object.position.x = -260;
      }
    }

    // MƯA THEO CHU KỲ

    const rainTime = elapsed % 600;
    const isRaining = rainTime >= 420 && rainTime <= 540;

    rain.visible = isRaining;

    if (isRaining && camera) {
      rain.position.x = camera.position.x;
      rain.position.y = camera.position.y + 8;
      rain.position.z = camera.position.z;

      for (let i = 0; i < RAIN_COUNT; i++) {
        const index = i * 3;

        rainPositions[index + 1] -= 18 * delta;

        if (rainPositions[index + 1] < 0) {
          rainPositions[index] = (Math.random() - 0.5) * 35;
          rainPositions[index + 1] = 20 + Math.random() * 8;
          rainPositions[index + 2] = (Math.random() - 0.5) * 35;
        }
      }

      rainGeometry.attributes.position.needsUpdate = true;
    }
  }

  // ==========================================
  // TRẢ VỀ
  // ==========================================

  return { update };
}
