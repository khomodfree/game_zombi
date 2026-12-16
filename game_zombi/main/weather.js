export function createWeather(THREE, scene) {
  const DAY_LENGTH = 20 * 60;

  // Vào game đúng 12h trưa
  let elapsed = (12 - 6) / 24 * DAY_LENGTH;

  const sky = new THREE.Color();
  const fogColor = new THREE.Color();

  // ÁNH SÁNG
  const ambient = new THREE.HemisphereLight(
    0xffe4bd,
    0x5c4a38,
    0.75
  );
  scene.add(ambient);

  const sunLight = new THREE.DirectionalLight(0xffd28a, 0);
  const moonLight = new THREE.DirectionalLight(0x9bb9e8, 0);

  scene.add(sunLight);
  scene.add(moonLight);
  scene.add(sunLight.target);
  scene.add(moonLight.target);

  // ==========================================
  // TEXTURE MẶT TRỜI
  // ==========================================
  const textureLoader = new THREE.TextureLoader();
  const sunTexture = textureLoader.load("game_zombi/texture/sun.png");

  const sunSpriteMaterial = new THREE.SpriteMaterial({
    map: sunTexture,
    transparent: true,
    depthWrite: false,
    fog: false,
    blending: THREE.AdditiveBlending,
    color: 0xffd796
  });

  const sunSprite = new THREE.Sprite(sunSpriteMaterial);
  // Thu nhỏ lại cho vừa mắt (trước đó 95 quá to)
  sunSprite.scale.set(38, 38, 1);

  const sunGroup = new THREE.Group();
  sunGroup.add(sunSprite);
  scene.add(sunGroup);

  // ==========================================
  // MẶT TRĂNG
  // ==========================================
  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(9, 1),
    new THREE.MeshBasicMaterial({
      color: 0xdce8ff,
      fog: false
    })
  );
  scene.add(moon);

  // MÂY LOW-POLY
  const clouds = [];
  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xffe9cf,
    flatShading: true
  });

  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();

    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(3 + Math.random() * 2, 1),
        cloudMaterial
      );

      puff.position.set(
        (j - 2) * 3,
        Math.random() * 1.5,
        Math.random() * 2
      );

      puff.scale.y = 0.55;
      cloud.add(puff);
    }

    cloud.position.set(
      (Math.random() - 0.5) * 450,
      55 + Math.random() * 30,
      (Math.random() - 0.5) * 450
    );

    cloud.userData.speed = 1 + Math.random() * 2;
    scene.add(cloud);
    clouds.push(cloud);
  }

  // MƯA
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
    color: 0xd9c2a8,
    size: 0.13,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  const rain = new THREE.Points(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  scene.add(rain);

  // ==========================================
  // MÀU TRỜI CAM VÀNG
  // ==========================================
  const skyKeys = [
    [0, 0x120e18],
    [4, 0x241a22],
    [5, 0x5a3d35],
    [6, 0xb56f4a],
    [7, 0xdc9a5e],
    [9, 0xf0b56d],
    [12, 0xf5c47a],
    [15, 0xeeaa62],
    [17, 0xd97c45],
    [18, 0xa8553a],
    [19, 0x4a3238],
    [21, 0x1d1724],
    [24, 0x120e18]
  ];

  function getSkyColor(hour) {
    let a = skyKeys[0];
    let b = skyKeys[1];

    for (let i = 0; i < skyKeys.length - 1; i++) {
      if (hour >= skyKeys[i][0] && hour <= skyKeys[i + 1][0]) {
        a = skyKeys[i];
        b = skyKeys[i + 1];
        break;
      }
    }

    const t = THREE.MathUtils.clamp(
      (hour - a[0]) / (b[0] - a[0]),
      0,
      1
    );

    return new THREE.Color(a[1]).lerp(new THREE.Color(b[1]), t);
  }

  // THỜI TIẾT
  let rainLevel = 0;
  let targetRain = 0;
  let weatherTimer = 45 + Math.random() * 45;

  function updateWeather(delta) {
    weatherTimer -= delta;

    if (weatherTimer <= 0) {
      targetRain = Math.random() < 0.45
        ? 0.3 + Math.random() * 0.7
        : 0;

      weatherTimer = 100 + Math.random() * 150;
    }

    rainLevel = THREE.MathUtils.damp(
      rainLevel,
      targetRain,
      0.035,
      delta
    );

    rainMaterial.opacity = rainLevel * 0.7;
  }

  // QUỸ ĐẠO MẶT TRỜI
  const SUN_RADIUS_X = 80;
  const SUN_MIN_Y = 260;
  const SUN_MAX_Y = 400;

  function getSunPosition(hour) {
    const progress = THREE.MathUtils.clamp((hour - 6) / 12, 0, 1);
    const angle = progress * Math.PI;
    const yArc = Math.sin(angle);

    return {
      x: Math.cos(angle) * SUN_RADIUS_X,
      y: SUN_MIN_Y + yArc * (SUN_MAX_Y - SUN_MIN_Y),
      z: 0
    };
  }

  function update(delta, camera) {
    elapsed += delta;

    const hour = (6 + elapsed / DAY_LENGTH * 24) % 24;

    const sunPos = getSunPosition(hour);
    const moonHour = (hour + 12) % 24;
    const moonPos = getSunPosition(moonHour);

    const cx = camera ? camera.position.x : 0;
    const cy = camera ? camera.position.y : 0;
    const cz = camera ? camera.position.z : 0;

    // Treo trên đầu theo X/Z người chơi, không theo hướng nhìn
    sunGroup.position.set(cx + sunPos.x, sunPos.y, cz + sunPos.z);
    moon.position.set(cx + moonPos.x, moonPos.y, cz + moonPos.z);

    const isDay = hour >= 6 && hour <= 18;
    sunGroup.visible = isDay;
    moon.visible = !isDay;

    const daylight = THREE.MathUtils.clamp(
      Math.sin(THREE.MathUtils.clamp((hour - 6) / 12, 0, 1) * Math.PI),
      0,
      1
    );

    const moonlight = THREE.MathUtils.clamp(
      Math.sin(THREE.MathUtils.clamp((moonHour - 6) / 12, 0, 1) * Math.PI),
      0,
      1
    );

    const weatherDim = 1 - rainLevel * 0.35;

    sunSpriteMaterial.opacity = THREE.MathUtils.clamp(
      0.35 + daylight * 0.65,
      0,
      1
    ) * weatherDim;

    sunLight.position.set(cx + sunPos.x, sunPos.y, cz + sunPos.z);
    moonLight.position.set(cx + moonPos.x, moonPos.y, cz + moonPos.z);

    sunLight.target.position.set(cx, cy, cz);
    moonLight.target.position.set(cx, cy, cz);

    sunLight.intensity = daylight * 3.2 * weatherDim;
    moonLight.intensity = moonlight * 0.14;
    ambient.intensity =
      0.03 + daylight * 0.78 * weatherDim + moonlight * 0.05;

    // Màu trời cam vàng, khi mưa ngả xám nâu
    sky.copy(getSkyColor(hour));
    sky.lerp(new THREE.Color(0x6e5c4c), rainLevel * 0.45);
    scene.background = sky;

    if (!scene.fog || !scene.fog.isFogExp2) {
      scene.fog = new THREE.FogExp2(0xd9a066, 0.0018);
    }

    fogColor.copy(sky);
    scene.fog.color.copy(fogColor);
    scene.fog.density = 0.0018 + rainLevel * 0.002;

    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.speed * delta;
      if (cloud.position.x > 260) cloud.position.x = -260;
    }

    rain.position.set(cx, 0, cz);

    const positions = rainGeometry.attributes.position.array;

    for (let i = 0; i < rainCount; i++) {
      const index = i * 3;

      positions[index + 1] -= delta * (25 + rainLevel * 25);
      positions[index] -= delta * 2;

      if (positions[index + 1] < 0) {
        positions[index] = (Math.random() - 0.5) * 70;
        positions[index + 1] = 35 + Math.random() * 10;
        positions[index + 2] = (Math.random() - 0.5) * 70;
      }
    }

    rainGeometry.attributes.position.needsUpdate = true;

    updateWeather(delta);
  }

  return {
    update,

    getTime() {
      return (6 + elapsed / DAY_LENGTH * 24) % 24;
    },

    getRainLevel() {
      return rainLevel;
    }
  };
    }
