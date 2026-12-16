export function createWeather(THREE, scene) {
  const DAY_LENGTH = 20 * 60;
  let elapsed = 0;

  const sky = new THREE.Color();
  const fog = new THREE.Color();

  // ÁNH SÁNG
  const ambient = new THREE.HemisphereLight(
    0xc5d9ff,
    0x596044,
    1.5
  );
  scene.add(ambient);

  // Ánh sáng vô hình, không tạo mô hình mặt trời
  const sunlight = new THREE.DirectionalLight(0xffffff, 1.2);
  sunlight.position.set(-80, 150, -60);
  scene.add(sunlight);

  // MÂY LOW-POLY
  const clouds = new THREE.Group();
  scene.add(clouds);

  const cloudMaterial = new THREE.MeshLambertMaterial({
    color: 0xf0f3f5,
    flatShading: true
  });

  for (let i = 0; i < 18; i++) {
    const cloud = new THREE.Group();

    const parts = 4 + Math.floor(Math.random() * 4);

    for (let j = 0; j < parts; j++) {
      const geometry = new THREE.IcosahedronGeometry(
        5 + Math.random() * 5,
        0
      );

      const mesh = new THREE.Mesh(geometry, cloudMaterial);

      mesh.position.set(
        (Math.random() - 0.5) * 15,
        Math.random() * 3,
        (Math.random() - 0.5) * 10
      );

      mesh.scale.y = 0.5;
      cloud.add(mesh);
    }

    cloud.position.set(
      (Math.random() - 0.5) * 400,
      65 + Math.random() * 35,
      (Math.random() - 0.5) * 400
    );

    clouds.add(cloud);
  }

  // MƯA
  const rainCount = 350;
  const rainPositions = new Float32Array(rainCount * 3);

  for (let i = 0; i < rainCount; i++) {
    rainPositions[i * 3] = (Math.random() - 0.5) * 100;
    rainPositions[i * 3 + 1] = Math.random() * 70;
    rainPositions[i * 3 + 2] = (Math.random() - 0.5) * 100;
  }

  const rainGeometry = new THREE.BufferGeometry();
  rainGeometry.setAttribute(
    "position",
    new THREE.BufferAttribute(rainPositions, 3)
  );

  const rainMaterial = new THREE.PointsMaterial({
    color: 0xaaccee,
    size: 0.16,
    transparent: true,
    opacity: 0.7
  });

  const rain = new THREE.Points(rainGeometry, rainMaterial);
  scene.add(rain);
  rain.visible = false;

  function update(delta, camera) {
    elapsed += delta;

    const time = (elapsed % DAY_LENGTH) / DAY_LENGTH;
    const hour = time * 24;

    let brightness = 1;

    if (hour >= 6 && hour < 18) {
      brightness = 1;
    } else if (hour >= 18 && hour < 20) {
      brightness = 1 - ((hour - 18) / 2) * 0.65;
    } else if (hour >= 4 && hour < 6) {
      brightness = 0.35 + ((hour - 4) / 2) * 0.65;
    } else {
      brightness = 0.35;
    }

    sky.setRGB(
      0.08 + brightness * 0.45,
      0.10 + brightness * 0.60,
      0.16 + brightness * 0.70
    );

    fog.copy(sky);

    scene.background.copy(sky);
    scene.fog.color.copy(fog);

    ambient.intensity = 0.35 + brightness * 1.15;
    sunlight.intensity = brightness * 1.2;

    // MÂY DI CHUYỂN
    clouds.children.forEach((cloud) => {
      cloud.position.x += delta * 1.5;

      if (cloud.position.x > 230) {
        cloud.position.x = -230;
      }
    });

    // MƯA THEO CHU KỲ
    const raining = time > 0.55 && time < 0.68;
    rain.visible = raining;

    if (raining && camera) {
      rain.position.copy(camera.position);

      const positions = rainGeometry.attributes.position;

      for (let i = 0; i < rainCount; i++) {
        let y = positions.getY(i) - delta * 45;

        if (y < -5) {
          y = 65 + Math.random() * 15;
        }

        positions.setY(i, y);
      }

      positions.needsUpdate = true;
    }
  }

  return { update };
      }
