export function createWeather(THREE, scene) {
  const group = new THREE.Group();
  scene.add(group);

  // =========================
  // THỜI GIAN
  // =========================

  const DAY_LENGTH = 20 * 60;
  let elapsed = 0;

  // Bắt đầu lúc bình minh
  const clockTime = () => (6 + elapsed / DAY_LENGTH * 24) % 24;

  // =========================
  // ÁNH SÁNG
  // =========================

  const ambient = new THREE.HemisphereLight(
    0xc5d9e8,
    0x555044,
    0.8
  );
  scene.add(ambient);

  const sunLight = new THREE.DirectionalLight(0xffe6bd, 2);
  scene.add(sunLight);

  const moonLight = new THREE.DirectionalLight(0x8da9df, 0);
  scene.add(moonLight);

  // =========================
  // MẶT TRỜI
  // =========================

  const sun = new THREE.Mesh(
    new THREE.IcosahedronGeometry(7, 2),
    new THREE.MeshBasicMaterial({ color: 0xffe5a3 })
  );
  group.add(sun);

  // =========================
  // MẶT TRĂNG
  // =========================

  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(5, 2),
    new THREE.MeshBasicMaterial({ color: 0xdce6ff })
  );
  group.add(moon);

  // =========================
  // MÂY LOW-POLY
  // =========================

  const clouds = [];

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xd5d9d7,
    flatShading: true
  });

  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();

    for (let j = 0; j < 5; j++) {
      const blob = new THREE.Mesh(
        new THREE.IcosahedronGeometry(
          2 + Math.random() * 1.8,
          1
        ),
        cloudMaterial
      );

      blob.position.set(
        (j - 2) * 2.5,
        Math.random() * 1.5,
        Math.random() * 2
      );

      blob.scale.y = 0.55;
      cloud.add(blob);
    }

    cloud.position.set(
      (Math.random() - 0.5) * 250,
      48 + Math.random() * 25,
      (Math.random() - 0.5) * 250
    );

    cloud.userData.speed = 1.2 + Math.random() * 2;
    group.add(cloud);
    clouds.push(cloud);
  }

  // =========================
  // MƯA
  // =========================

  const rainCount = 450;
  const rainPositions = new Float32Array(rainCount * 3);

  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 70;
    rainPositions[i * 3 + 1] = Math.random() * 40;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 70;
  }

  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(rainPositions, 3)
  );

  const rainMaterial = new THREE.PointsMaterial({
    color: 0xb8d4ed,
    size: 0.13,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  const rain = new THREE.Points(rainGeometry, rainMaterial);
  scene.add(rain);

  // =========================
  // BẦU TRỜI
  // =========================

  const sky = new THREE.Color();
  const fogColor = new THREE.Color();

  const skyKeys = [
    { hour: 0, color: 0x07101e },
    { hour: 5, color: 0x283d58 },
    { hour: 7, color: 0xa9a99a },
    { hour: 10, color: 0x8ebbd4 },
    { hour: 14, color: 0x83b4d0 },
    { hour: 17, color: 0xd58c65 },
    { hour: 19, color: 0x27364d },
    { hour: 21, color: 0x101a30 },
    { hour: 24, color: 0x07101e }
  ];

  function getSkyColor(hour) {
    let a = skyKeys[0];
    let b = skyKeys[1];

    for (let i = 0; i < skyKeys.length - 1; i++) {
      if (hour >= skyKeys[i].hour && hour <= skyKeys[i + 1].hour) {
        a = skyKeys[i];
        b = skyKeys[i + 1];
        break;
      }
    }

    const t = THREE.MathUtils.clamp(
      (hour - a.hour) / (b.hour - a.hour),
      0,
      1
    );

    return new THREE.Color(a.color).lerp(
      new THREE.Color(b.color),
      t
    );
  }

  // =========================
  // THỜI TIẾT NGẪU NHIÊN
  // =========================

  let rainLevel = 0;
  let targetRain = 0;
  let weatherTimer = 35 + Math.random() * 40;

  function updateWeather(delta) {
    weatherTimer -= delta;

    if (weatherTimer <= 0) {
      targetRain = Math.random() < 0.48
        ? 0.35 + Math.random() * 0.65
        : 0;

      weatherTimer = 90 + Math.random() * 130;
    }

    rainLevel = THREE.MathUtils.damp(
      rainLevel,
      targetRain,
      0.12,
      delta
    );

    rainMaterial.opacity = rainLevel * 0.75;
  }

  // =========================
  // CẬP NHẬT MƯA
  // =========================

  function updateRain(delta, camera) {
    const positions = rainGeometry.attributes.position.array;

    if (camera) {
      rain.position.x = camera.position.x;
      rain.position.z = camera.position.z;
    }

    for (let i = 0; i < rainCount; i++) {
      const index = i * 3;

      positions[index + 1] -= delta * (24 + rainLevel * 24);

      positions[index] -= delta * 2;

      if (positions[index + 1] < 0) {
        positions[index + 1] = 35 + Math.random() * 10;
        positions[index] = (Math.random() - 0.5) * 70;
        positions[index + 2] = (Math.random() - 0.5) * 70;
      }
    }

    rainGeometry.attributes.position.needsUpdate = true;
  }

  // =========================
  // CẬP NHẬT TOÀN BỘ
  // =========================

  function update(delta, camera) {
    elapsed += delta;

    const hour = clockTime();
    const angle = (elapsed / DAY_LENGTH) * Math.PI * 2;

    const radius = 180;

    const sunX = Math.cos(angle) * radius;
    const sunY = Math.sin(angle) * radius;

    const moonX = -sunX;
    const moonY = -sunY;

    sun.position.set(sunX, sunY, -80);
    moon.position.set(moonX, moonY, -80);

    sun.visible = sunY > -15;
    moon.visible = moonY > -15;

    sunLight.position.copy(sun.position);
    moonLight.position.copy(moon.position);

    const daylight = THREE.MathUtils.clamp(
      sunY / 100,
      0,
      1
    );

    sunLight.intensity = daylight * 2.1;
    moonLight.intensity = THREE.MathUtils.clamp(
      moonY / 100,
      0,
      1
    ) * 0.35;

    ambient.intensity = 0.18 + daylight * 0.72;
    ambient.color.set(0xbed5e5);
    ambient.groundColor.set(0x514b42);

    // Bầu trời chuyển màu
    sky.copy(getSkyColor(hour));

    // Mưa làm trời tối hơn
    sky.lerp(new THREE.Color(0x53616c), rainLevel * 0.48);

    scene.background = sky;

    // Sương mù
    if (!scene.fog || !scene.fog.isFogExp2) {
      scene.fog = new THREE.FogExp2(0x87a1ad, 0.002);
    }

    fogColor.copy(sky);
    scene.fog.color.copy(fogColor);
    scene.fog.density = 0.0018 + rainLevel * 0.003;

    // Mây di chuyển
    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.speed * delta;

      if (cloud.position.x > 150) {
        cloud.position.x = -150;
      }
    }

    updateWeather(delta);
    updateRain(delta, camera);
  }

  // =========================
  // ĐIỀU KHIỂN
  // =========================

  return {
    update,

    getTime() {
      return clockTime();
    },

    getRainLevel() {
      return rainLevel;
    }
  };
}
