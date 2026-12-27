import * as T from 'three';

// A single textured layer below the active heap, outside all hit testing.
// Never draw decorative food in manual mode.
export function reserve(scene, types) {
  // Cache ingredient stamps. Rebuilding thousands of gradients at a reset
  // creates a burst of short-lived canvas and JS allocations.
  const stamps = types.map(([, color], k) =>
    Array.from({ length: 5 }, (_, j) => {
      const stamp = document.createElement('canvas');
      stamp.width = stamp.height = 72;
      const ctx = stamp.getContext('2d');
      ctx.translate(36, 36);
      ctx.scale(24, 24);
      const tint = new T.Color(color).multiplyScalar(
        (k === 5 ? 0.95 : 0.49) + (0.37 * j) / 4,
      );
      ctx.fillStyle = '#150e0ac0';
      ctx.beginPath();
      ctx.ellipse(0.12, 0.19, 1.12, 1.15, 0, 0, Math.PI * 2);
      ctx.fill();
      const shade = ctx.createRadialGradient(-0.28, -0.4, 0.03, 0, 0, 1.13);
      shade.addColorStop(
        0,
        tint.clone().lerp(new T.Color(0xfff1ba), 0.29).getStyle(),
      );
      shade.addColorStop(0.55, tint.getStyle());
      shade.addColorStop(1, tint.multiplyScalar(0.39).getStyle());
      ctx.fillStyle = shade;
      ctx.beginPath();
      if (k === 1) ctx.roundRect(-1, -0.98, 2, 1.96, 0.6);
      else ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      return stamp;
    }),
  );
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 640;
  const ctx = canvas.getContext('2d');
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  const mesh = new T.Mesh(
    new T.PlaneGeometry(8.4, 4.5),
    new T.MeshLambertMaterial({ map: texture, alphaTest: 0.36 }),
  );
  mesh.receiveShadow = true;
  scene.add(mesh);
  return {
    fill(cells, pair, watch, round) {
      mesh.visible = watch;
      if (!watch) return;
      let seed = round * 7133;
      const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      ctx.clearRect(0, 0, 1280, 640);
      for (let i = 0; i < 1580; i++) {
        const [x, y] = cells[Math.floor(rand() * cells.length)];
        const k = pair[rand() < (pair[0] === 0 ? 0.72 : 0.56) ? 0 : 1];
        const [, , a, b] = types[k],
          scale = 123 + rand() * 37;
        const shade = Math.floor(rand() * 5);
        ctx.save();
        ctx.translate(
          640 + x * 153 + rand() * 44 - 22,
          320 - (y - 2) * 162 + rand() * 40 - 20,
        );
        ctx.rotate(rand() * Math.PI * 2);
        ctx.scale(a * scale, b * scale);
        ctx.drawImage(stamps[k][shade], -1.5, -1.5, 3, 3);
        ctx.restore();
      }
      texture.needsUpdate = true;
      mesh.position.set(0, 2.25, 0.003);
    },
    drain(t) {
      if (!mesh.visible) return;
      mesh.position.y = 2.25 + 6 * t;
    },
  };
}
