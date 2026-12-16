const textureLoader = new THREE.TextureLoader();

const sunTexture = textureLoader.load("game_zombi/texture/sun.png", (t) => {
  const img = t.image;
  const c = document.createElement("canvas");
  c.width = img.width;
  c.height = img.height;
  const ctx = c.getContext("2d");
  ctx.drawImage(img, 0, 0);

  const data = ctx.getImageData(0, 0, c.width, c.height);
  const d = data.data;

  for (let i = 0; i < d.length; i += 4) {
    const r = d[i], g = d[i + 1], b = d[i + 2];

    // Nền trắng tinh -> trong suốt
    if (r > 240 && g > 240 && b > 240) {
      d[i + 3] = 0;
    }
    // Viền trắng nhạt quanh mặt trời -> giảm alpha mềm
    else if (r > 220 && g > 220 && b > 220) {
      d[i + 3] = Math.max(0, 255 - ((r + g + b) / 3 - 220) * 8);
    }
  }

  ctx.putImageData(data, 0, 0);

  t.image = c;
  t.needsUpdate = true;
});

sunTexture.colorSpace = THREE.SRGBColorSpace;

const sunSpriteMaterial = new THREE.SpriteMaterial({
  map: sunTexture,
  transparent: true,
  depthWrite: false,
  fog: false,
  blending: THREE.NormalBlending,
  toneMapped: false
});

const sunSprite = new THREE.Sprite(sunSpriteMaterial);
sunSprite.scale.set(38, 38, 1);
