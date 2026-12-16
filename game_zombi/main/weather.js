export function createWeather(THREE, scene) {
  const DAY_LENGTH = 1200;
  let elapsed = 0;

  // ÁNH SÁNG
  const ambient = new THREE.HemisphereLight(
    0xc5d9e8,
    0x514b42,
    0.8
  );
  scene.add(ambient);

  const sunLight = new THREE.DirectionalLight(0xffe5bd, 0);
  const moonLight = new THREE.DirectionalLight(0x9bb9e8, 0);

  scene.add(sunLight);
  scene.add(moonLight);

  // MẶT TRỜI SPRITE KHÔNG CẦN TEXTURE
  const sunCanvas = document.createElement("canvas");
  sunCanvas.width = 64;
  sunCanvas.height = 64;

  const ctx = sunCanvas.getContext("2d");

  const gradient = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  gradient.addColorStop(0, "#fffbd0");
  gradient.addColorStop(0.65, "#ffcc70");
  gradient.addColorStop(1, "rgba(255,180,70,0)");

  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 64, 64);

  const sunTexture = new THREE.CanvasTexture(sunCanvas);
  sunTexture.colorSpace = THREE.SRGBColorSpace;

  const sun = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: sunTexture,
      transparent: true,
      depthWrite: false,
      fog: false,
      toneMapped: false
    })
  );

  sun.scale.set(38, 38, 1);
  scene.add(sun);

  // MẶT TRĂNG
  const moon = new THREE.Mesh(
    new THREE.IcosahedronGeometry(5, 1),
    new THREE.MeshBasicMaterial({
      color: 0xdce8ff
    })
  );
  scene.add(moon);

  // MÂY LOW-POLY
  const clouds = [];

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xe0e4e2,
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
    color: 0xb9d9ee,
    size: 0.13,
    transparent: true,
    opacity: 0,
    depthWrite: false
  });

  const rain = new THREE.Points(rainGeometry, rainMaterial);
  rain.frustumCulled = false;
  scene.add(rain);

  // MÀU TRỜI
  const skyKeys = [
    [0, 0x07101e],
    [4, 0x111d32],
    [5, 0x34445a],
    [6, 0x8c7770],
    [7, 0xa8a99b],
    [10, 0x8ebbd4],
    [14, 0x83b4d0],
    [16, 0xd69b75],
    [17, 0xe58c61],
    [18, 0xb75e50],
    [19, 0x27364d],
    [21, 0x101a30],
    [24, 0x07101e]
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

    return new THREE.Color(0x07101e);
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

  // QUỸ ĐẠO MẶT TRỜI
  function getPosition(hour) {
    const progress = THREE.MathUtils.clamp(
      (hour - 6) / 12,
      0,
      1
    );

    const angle = progress * Math.PI;

    return {
      x: Math.cos(angle) * 45,
      y: Math.sin(angle) * 100
    };
  }

  // CẬP NHẬT
  function update(delta, camera) {
    elapsed += delta;

    const hour = (6 + elapsed / DAY_LENGTH * 24) % 24;

    const sunPos = getPosition(hour);
    const moonPos = getPosition((hour + 12) % 24);

    const cx = camera ? camera.position.x : 0;
    const cy = camera ? camera.position.y : 0;
    const cz = camera ? camera.position.z : 0;

    const yaw = camera ? camera.rotation.y : 0;

    const fx = -Math.sin(yaw);
    const fz = -Math.cos(yaw);
    const rx = Math.cos(yaw);
    const rz = -Math.sin(yaw);

    function place(object, pos) {
      object.position.set(
        cx + fx * 140 + rx * pos.x,
        cy + pos.y,
        cz + fz * 140 + rz * pos.x
      );
    }

    place(sun, sunPos);
    place(moon, moonPos);

    sun.visible = hour >= 6 && hour <= 18;
    moon.visible = !sun.visible;

    sunLight.position.copy(sun.position);
    moonLight.position.copy(moon.position);

    sunLight.target.position.set(cx, cy, cz);
    moonLight.target.position.set(cx, cy, cz);

    // ÁNH SÁNG
    const daylight = THREE.MathUtils.clamp(
      sunPos.y / 100,
      0,
      1
    );

    const moonlight = THREE.MathUtils.clamp(
      moonPos.y / 100,
      0,
      1
    );

    sunLight.intensity =
      daylight * 2 * (1 - rainLevel * 0.45);

    moonLight.intensity = moonlight * 0.35;

    ambient.intensity =
      0.45 + daylight * 0.65 + moonlight * 0.12;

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
    scene.fog.density = 0.0018 + rainLevel * 0.002;

    // MÂY
    for (const cloud of clouds) {
      cloud.position.x += cloud.userData.speed * delta;

      if (cloud.position.x > 260) {
        cloud.position.x = -260;
      }
    }

    // MƯA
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
      return (6 + elapsed / DAY_LENGTH * 24) % 24;
    },

    getRainLevel() {
      return rainLevel;
    }
  };
}
