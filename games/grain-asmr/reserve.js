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
      const soft = ctx.createRadialGradient(0.1, 0.16, 0.7, 0.1, 0.16, 1.36);
      soft.addColorStop(0, 'rgba(26,15,8,.5)');
      soft.addColorStop(1, 'rgba(26,15,8,0)');
      ctx.fillStyle = soft;
      ctx.fillRect(-1.5, -1.5, 3, 3);
      const shade = ctx.createRadialGradient(-0.28, -0.4, 0.03, 0, 0, 1.13);
      shade.addColorStop(
        0,
        tint.clone().lerp(new T.Color(0xfff1ba), 0.29).getStyle(),
      );
      shade.addColorStop(0.55, tint.getStyle());
      shade.addColorStop(1, tint.multiplyScalar(0.52).getStyle());
      ctx.fillStyle = shade;
      ctx.beginPath();
      if (k === 1) ctx.roundRect(-1, -0.98, 2, 1.96, 0.6);
      else ctx.ellipse(0, 0, 1, 1, 0, 0, Math.PI * 2);
      ctx.fill();
      if (k === 1) {
        // The pale germ and a crown crease keep a kernel from reading as a bead.
        ctx.clip();
        const germ = ctx.createRadialGradient(-0.05, 0.85, 0.05, -0.05, 0.85, 0.85);
        germ.addColorStop(0, 'rgba(255,240,196,.85)');
        germ.addColorStop(1, 'rgba(255,240,196,0)');
        ctx.fillStyle = germ;
        ctx.fillRect(-1, -1, 2, 2);
        ctx.strokeStyle = 'rgba(140,66,8,.35)';
        ctx.lineWidth = 0.09;
        ctx.beginPath();
        ctx.moveTo(-0.55, -0.42);
        ctx.quadraticCurveTo(0, -0.7, 0.55, -0.42);
        ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,252,236,.5)';
      ctx.beginPath();
      ctx.ellipse(-0.36, -0.42, 0.2, 0.13, -0.6, 0, Math.PI * 2);
      ctx.fill();
      return stamp;
    }),
  );
  // Upload the stamp sheet once. Each change only streams 1,580 tiny
  // transforms and atlas coordinates, never a new full-size bitmap.
  const canvas = document.createElement('canvas');
  canvas.width = 5 * 72;
  canvas.height = types.length * 72;
  const ctx = canvas.getContext('2d');
  stamps.forEach((row, k) =>
    row.forEach((img, j) => ctx.drawImage(img, j * 72, k * 72)),
  );
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.generateMipmaps = false;
  texture.minFilter = T.LinearFilter;
  const total = 1580;
  const quad = new T.PlaneGeometry(3, 3);
  const tile = new T.InstancedBufferAttribute(new Float32Array(total * 3), 3);
  quad.setAttribute('tile', tile);
  const progress = { value: 0 };
  const look = (progress, grow) => new T.ShaderMaterial({
    uniforms: { sheet: { value: texture }, progress },
    transparent: true,
    depthWrite: false,
    vertexShader: `
      attribute vec3 tile;
      uniform float progress;
      varying vec2 sampleAt;
      void main(){
        sampleAt=(tile.xy+uv*0.96+0.02)/vec2(5.,8.);
        float size=${grow ? '' : '1.-'}smoothstep(tile.z,tile.z+.17,progress);
        gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position*size,1.);
      }`,
    fragmentShader: `
      uniform sampler2D sheet;
      varying vec2 sampleAt;
      void main(){
        vec4 grain=texture2D(sheet,sampleAt);
        if(grain.a<.02) discard;
        gl_FragColor=vec4(grain.rgb*vec3(1.23,1.11,.96),grain.a);
        #include <colorspace_fragment>
      }`,
  });
  function batch(geometry, size, value, grow) {
    const m = new T.InstancedMesh(geometry, look(value, grow), size);
    m.frustumCulled = false;
    m.renderOrder = -3;
    scene.add(m);
    return m;
  }
  const mesh = batch(quad, total, progress, false);
  // What leaves the heap arrives here. Purely visual, watch mode only.
  const portion = 210;
  const pit = document.createElement('canvas');
  pit.width = pit.height = 64;
  const p = pit.getContext('2d');
  const dark = p.createRadialGradient(32, 32, 12, 32, 32, 32);
  dark.addColorStop(0, 'rgba(18,9,4,.5)');
  dark.addColorStop(1, 'rgba(18,9,4,0)');
  p.fillStyle = dark;
  p.fillRect(0, 0, 64, 64);
  const pitMap = new T.CanvasTexture(pit);
  const heaps = [-1, 1].map((side) => {
    const shade = new T.Mesh(
      new T.PlaneGeometry(3.3, 3.3),
      new T.MeshBasicMaterial({ map: pitMap, transparent: true, depthWrite: false }),
    );
    shade.renderOrder = -4;
    scene.add(shade);
    const geometry = new T.PlaneGeometry(3, 3);
    const spots = new T.InstancedBufferAttribute(new Float32Array(portion * 3), 3);
    geometry.setAttribute('tile', spots);
    const amount = { value: 0 };
    return { side, shade, spots, amount, landed: 0, mesh: batch(geometry, portion, amount, true) };
  });
  const matrix = new T.Matrix4();
  let taken = 0;
  return {
    fill(cells, pair, watch, round) {
      mesh.visible = watch;
      for (const h of heaps) h.mesh.visible = h.shade.visible = watch;
      if (!watch) return;
      progress.value = taken = 0;
      let seed = round * 7133;
      const rand = () =>
        (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
      function place(m, i, px, py, w, h, angle) {
        const c = Math.cos(angle),
          s = Math.sin(angle);
        matrix.set(c * w, -s * h, 0, px, s * w, c * h, 0, py, 0, 0, 1, 0, 0, 0, 0, 1);
        m.setMatrixAt(i, matrix);
      }
      for (let i = 0; i < total; i++) {
        const [x, y] = cells[Math.floor(rand() * cells.length)];
        const k = pair[rand() < (pair[0] === 0 ? 0.72 : 0.56) ? 0 : 1];
        const [, , a, b] = types[k],
          scale = 123 + rand() * 37;
        const shade = Math.floor(rand() * 5);
        const px = x + (rand() - 0.5) * 0.29,
          py = (y - 2) * 1.14 + (rand() - 0.5) * 0.31;
        place(mesh, i, px, py, (a * scale) / 153, (b * scale) / 142, rand() * Math.PI * 2);
        // Spread each pickup across the mound. Outer kernels recede first.
        tile.setXYZ(
          i,
          shade,
          7 - k,
          Math.max(
            0,
            ((i * 617) % total) / total + 0.07 - 0.05 * Math.hypot(px, py),
          ),
        );
      }
      tile.needsUpdate = mesh.instanceMatrix.needsUpdate = true;
      mesh.position.set(0, 2.25, 0.003);
      for (const [side, h] of heaps.entries()) {
        h.amount.value = h.landed = 0;
        const k = pair[side];
        const [, , a, b] = types[k];
        for (let i = 0; i < portion; i++) {
          // Outer grains draw first so the middle sits on top of the mound.
          const out = 1 - i / portion;
          const reach = 1.16 * Math.sqrt(out) * (0.93 + rand() * 0.14);
          const turn = i * 2.39996 + rand() * 0.5;
          // Thin grains need a little more body to read as a full bowl.
          const scale = (b < 0.05 ? 1.12 : 0.86) + rand() * 0.2;
          place(
            h.mesh, i, Math.cos(turn) * reach, Math.sin(turn) * reach,
            a * scale, b * scale * 1.08, rand() * Math.PI * 2,
          );
          // Lit from the upper left, so the pile reads as a mound, not a disc.
          const lit = (Math.sin(turn) - Math.cos(turn)) * reach * 1.15;
          const light = Math.max(
            0,
            Math.min(4, Math.round(1.6 + (1 - out) * 1.3 + lit + rand() * 0.9)),
          );
          h.spots.setXYZ(i, light, 7 - k, out * 0.8 + rand() * 0.03);
        }
        h.spots.needsUpdate = h.mesh.instanceMatrix.needsUpdate = true;
        h.mesh.position.set(h.side * 2.04, -2.14, 0.004);
      }
    },
    landed(side, correct) {
      taken++;
      if (correct) heaps[side].landed++;
    },
    drain(t, seconds) {
      if (!mesh.visible) return;
      progress.value +=
        (Math.min(1.12, taken / 40) - progress.value) *
        (1 - Math.exp(-seconds * 3));
      mesh.position.y = 2.25 + 6 * t;
      for (const h of heaps) {
        h.amount.value +=
          (Math.min(1, h.landed / 15) - h.amount.value) *
          (1 - Math.exp(-seconds * 3));
        h.mesh.position.y = -2.14 + 10.4 * t;
        h.shade.position.set(h.side * 2.04 + 0.1, h.mesh.position.y - 0.12, 0.003);
        h.shade.scale.setScalar(Math.max(0.001, Math.sqrt(h.amount.value)));
      }
    },
  };
}
