
export function createWeather(THREE, scene) {
  const DAY_LENGTH = 1200;
  let elapsed = 0;

  // ÁNH SÁNG
  const ambient = new THREE.HemisphereLight(
    0xc5d9e8,
    0x514b42,
    1.1
  );
  scene.add(ambient);

  const sunlight = new THREE.DirectionalLight(
    0xffe5bd,
    1.5
  );
  sunlight.position.set(-80, 150, -60);
  sunlight.target.position.set(0, 0, 0);
  scene.add(sunlight, sunlight.target);

  // MÂY
  const clouds = [];

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xe0e4e2,
    flatShading: true
  });

  for (let i = 0; i < 14; i++) {
    const cloud = new THREE.Group();

    for (let j = 0; j < 5; j++) {
      const puff = new THREE.Mesh(
        new THREE.IcosahedronGeometry(
          3 + Math.random() * 2,
          1
        ),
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
    color: 0xb9d9ee,
    size: 0.13,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  const rain = new THREE.Points(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  scene.add(rain);

  // CHU KỲ MÀU TRỜI
  const skyKeys = [
    [0, 0x080d1b],
    [4, 0x111d32],
    [5, 0x35445d],
    [6, 0x897b80],
    [7, 0xb3a18d],
    [9, 0x9dc1d5],
    [12, 0x87b8d5],
    [14, 0x83b4d0],
    [15, 0xd4a17f],
    [16, 0xe99a6c],
    [17, 0xc87964],
    [18, 0x704d5d],
    [19, 0x29354e],
    [21, 0x111b30],
    [24, 0x080d1b]
  ];

  function getSkyColor(hour) {
    for (let i = 0; i < skyKeys.length - 1; i++) {
      const a = skyKeys[i];
      const b = skyKeys[i + 1];

      if (hour >= a[0] && hour <= b[0]) {
        const t = (hour - a[0]) / (b[0] - a[0]);

        return new THREE.Color(a[1]).lerp(
          new THREE.Color(b[1]),
          t
        );
      }
    }

    return new THREE.Color(0x080d1b);
  }

  // CƯỜNG ĐỘ ÁNH SÁNG THEO GIỜ
  const lightKeys = [
    [0, 0.12],
    [4, 0.12],
    [5, 0.22],
    [6, 0.42],
    [7, 0.75],
    [9, 1.15],
    [12, 1.5],
    [14, 1.45],
    [15, 1.25],
    [16, 0.95],
    [17, 0.65],
    [18, 0.35],
    [19, 0.18],
    [21, 0.12],
    [24, 0.12]
  ];

  function getLight(hour) {
    for (let i = 0; i < lightKeys.length - 1; i++) {
      const a = lightKeys[i];
      const b = lightKeys[i + 1];

      if (hour >= a[0] && hour <= b[0]) {
        const t = (hour - a[0]) / (b[0] - a[0]);

        return THREE.MathUtils.lerp(a[1], b[1], t);
      }
    }

    return 0.12;
  }

  // THỜI TIẾT
  let rainLevel = 0;
  let targetRain = 0;
  let weatherTimer = 45;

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

  // CẬP NHẬT
  function update(delta, camera) {
    elapsed += delta;

    const hour = (12 + elapsed / DAY_LENGTH * 24) % 24;

    const brightness = getLight(hour);

    // ÁNH SÁNG
    sunlight.intensity =
      brightness * (1 - rainLevel * 0.4);

    ambient.intensity =
      0.12 + brightness * 0.65;

    // MÀU ÁNH SÁNG
    if (hour >= 15 && hour <= 19) {
      sunlight.color.set(0xffa66e);
      ambient.color.set(0xffc49b);
    } else if (hour >= 5 && hour < 7) {
      sunlight.color.set(0xffc18c);
      ambient.color.set(0xb7b9cb);
    } else if (hour > 19 || hour < 5) {
      sunlight.color.set(0x7898cf);
      ambient.color.set(0x8295bd);
    } else {
      sunlight.color.set(0xfff0d5);
      ambient.color.set(0xc5d9e8);
    }

    // BẦU TRỜI
    const sky = getSkyColor(hour);

    sky.lerp(
      new THREE.Color(0x596772),
      rainLevel * 0.48
    );

    scene.background = sky;

    // SƯƠNG
    if (!scene.fog || !scene.fog.isFogExp2) {
      scene.fog = new THREE.FogExp2(0x87a1ad, 0.0018);
    }

    scene.fog.color.copy(sky);

    scene.fog.density =
      0.0018 + rainLevel * 0.002;

    // MÂY
    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.speed * delta;

      if (cloud.position.x > 260) {
        cloud.position.x = -260;
      }
    }

    // MƯA
    const cx = camera ? camera.position.x : 0;
    const cz = camera ? camera.position.z : 0;

    rain.position.set(cx, 0, cz);

    const positions = rainGeometry.attributes.position.array;

    for (let i = 0; i < rainCount; i++) {
      const index = i * 3;

      positions[index + 1] -=
        delta * (25 + rainLevel * 25);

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
      return (12 + elapsed / DAY_LENGTH * 24) % 24;
    },

    getRainLevel() {
      return rainLevel;
    }
  };
}
