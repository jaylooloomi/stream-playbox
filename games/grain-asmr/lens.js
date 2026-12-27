import * as T from "three";

// A second orthographic view, never a transform of the input camera.
export function makeLens(renderer, scene, camera) {
  const close = new T.OrthographicCamera(-0.6, 0.6, 0.6, -0.6, 0.1, 40);
  close.position.z = 20;
  const rt = new T.WebGLRenderTarget(320, 320);
  // The screen uses sRGB and the close-up texture is linear. Three caches
  // output-space parameters per material. Keep two bindings for this fixed
  // scene so that alternating passes don't rebuild every program descriptor.
  const bindings = [];
  function bindMesh(mesh) {
    if (!mesh.isMesh) return;
    const main = mesh.material;
    const detail = main.clone();
    if (main.isShaderMaterial) detail.uniforms = main.uniforms;
    if (main.color) detail.color = main.color;
    bindings.push({ mesh, main, detail });
  }
  const overlay = new T.Scene(),
    flat = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  const mat = new T.ShaderMaterial({
    uniforms: { photo: { value: rt.texture }, fade: { value: 0 } },
    depthTest: false,
    depthWrite: false,
    transparent: true,
    vertexShader:
      "varying vec2 v; void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}",
    fragmentShader: `varying vec2 v;uniform sampler2D photo;uniform float fade;
  void main(){
   float r=length(v-.5);
   vec3 c=mix(texture2D(photo,v).rgb,vec3(.86,.64,.32),smoothstep(.478,.485,r));
   gl_FragColor=vec4(c,fade*(1.-smoothstep(.49,.50,r)));
   #include <colorspace_fragment>
  }`,
  });
  overlay.add(new T.Mesh(new T.PlaneGeometry(2, 2), mat));
  let shot,
    age = 0,
    alpha = 0;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  return {
    clear() {
      shot = null;
      alpha = 0;
    },
    focus(kind, position, grip) {
      if (shot && shot.kind !== kind && kind !== "slip") alpha = 0;
      shot = { kind, grip };
      age = 0;
      const span = grip?.offsets.at(-1) ?? 0;
      const r = kind === "bowl" ? 1.45 : Math.max(0.52, span / 2 + 0.31);
      close.left = close.bottom = -r;
      close.right = close.top = r;
      close.updateProjectionMatrix();
      close.position.set(position.x, position.y - span / 2, 20);
    },
    draw(seconds) {
      if (!shot) return;
      age += seconds;
      const width = innerWidth,
        height = innerHeight;
      const margin = (width - (4.2 * width) / camera.right) / 2;
      const top = (height - (4.2 * height) / camera.top) / 2;
      const side = margin > top - 60;
      const d = Math.floor(Math.min(268, side ? margin - 22 : top - 74));
      if (d < 74) return;
      const x = side ? 12 : (width - d) / 2,
        y = side ? (height - d) / 2 : height - d - 68;
      if (shot.grip && !reduce.matches) {
        const items = shot.grip.items;
        const a = items[0].body.translation();
        const b = items.at(-1).body.translation();
        // Keep both ends inside the circular crop, even on a slow frame.
        const k = 1 - Math.exp(-seconds * 17);
        const x = (a.x + b.x) / 2,
          y = (a.y + b.y) / 2;
        const dx = close.position.x - x,
          dy = close.position.y - y;
        const margin = Math.max(
          0,
          close.right * 0.92 - 0.17 - Math.hypot(a.x - b.x, a.y - b.y) / 2,
        );
        const lag = Math.min(1 - k, margin / (Math.hypot(dx, dy) || 1));
        close.position.x = x + dx * lag;
        close.position.y = y + dy * lag;
      }
      alpha = Math.max(
        0,
        Math.min(1, alpha + (age < 1.25 ? 1 : -1) * seconds * 5),
      );
      if (!alpha) {
        shot = null;
        return;
      }
      mat.uniforms.fade.value = alpha;
      renderer.shadowMap.autoUpdate = false;
      renderer.setRenderTarget(rt);
      if (!bindings.length) scene.traverse(bindMesh);
      for (const b of bindings) b.mesh.material = b.detail;
      renderer.render(scene, close);
      for (const b of bindings) b.mesh.material = b.main;
      renderer.setRenderTarget(null);
      renderer.shadowMap.autoUpdate = true;
      renderer.autoClear = false;
      renderer.setViewport(x, y, d, d);
      renderer.render(overlay, flat);
      renderer.setViewport(0, 0, width, height);
      renderer.autoClear = true;
    },
  };
}

export function dish(side) {
  const group = new T.Group();
  group.position.set(side * 2.04, -2.14, 0.002);
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d");
  const gradient = g.createRadialGradient(272, 269, 1, 256, 256, 256);
  const palette =
    side < 0
      ? ["#609a9a", "#44777a", "#26515a", "#132d39", "#52828a", "#b0d6ce"]
      : ["#cd9661", "#af7044", "#804728", "#542610", "#ca8e51", "#ffdeb1"];
  [0, 0.52, 0.81, 0.9, 0.96, 1].forEach((v, i) =>
    gradient.addColorStop(v, palette[i]),
  );
  g.fillStyle = gradient;
  g.fillRect(0, 0, 512, 512);
  for (let j = 0; j < 5000; j++) {
    g.fillStyle = j % 2 ? "#150e0836" : "#fffde136";
    g.fillRect((j * 137.79) % 512, (j * j * 47.81) % 512, 1.5, 1.4);
  }
  for (const [r, w] of [
    [251, 4],
    [242, 1],
    [184, 1.5],
    [180, 1],
  ]) {
    g.strokeStyle = "#f6ce91";
    g.lineWidth = w;
    g.beginPath();
    g.arc(256, 256, r, 0, Math.PI * 2);
    g.stroke();
  }
  for (const [start, alpha] of [
    [0.3, 0.42],
    [3.5, 0.7],
  ]) {
    g.beginPath();
    g.lineCap = "round";
    g.strokeStyle = "rgba(255,251,224," + alpha + ")";
    g.lineWidth = 6;
    g.arc(256, 256, 233, start, start + 0.57);
    g.stroke();
  }
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const disc = new T.Mesh(
    new T.CircleGeometry(1.82, 96),
    new T.MeshStandardMaterial({ map, roughness: 0.45 }),
  );
  disc.receiveShadow = true;
  group.add(disc);
  const rim = new T.Mesh(
    new T.TorusGeometry(1.8, 0.026, 8, 96),
    new T.MeshStandardMaterial({ color: 0xeac08a, roughness: 0.3 }),
  );
  group.add(rim);
  return group;
}
