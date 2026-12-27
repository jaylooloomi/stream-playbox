import type { Lens } from './director';
import { Spill } from './spill';
import { flavors } from './flavors';
import { Resolution } from './quality';
import { SIZE } from './sand';
import * as T from 'three';

function ruler() {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 160;
  const ctx = canvas.getContext('2d')!;
  const metal = ctx.createLinearGradient(0, 0, 0, 160);
  ['#857e76', '#fefdfb', '#cbc5be', '#9b9795', '#eeeae8', '#787070'].forEach((c, i) =>
    metal.addColorStop(i / 5, c),
  );
  ctx.fillStyle = metal;
  ctx.fillRect(0, 0, 1200, 160);
  for (let i = 0; i < 2000; i++) {
    ctx.fillStyle = Math.random() < 0.5 ? '#fff1' : '#00000008';
    ctx.fillRect(Math.random() * 1200, Math.random() * 160, 100, 0.6);
  }
  ctx.fillStyle = '#433d39';
  ctx.font = '28px Arial';
  for (let i = 0; i < 100; i++) {
    const x = 14 + i * 12;
    ctx.fillRect(x, 0, 2, i % 10 === 0 ? 54 : i % 5 === 0 ? 40 : 27);
    if (i % 10 === 0) ctx.fillText(String(i / 10), x - 7, 84);
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  return new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map }));
}

type BladePose = {
  x: number;
  y: number;
  radius: number;
  angle: number;
  lean: number;
  travel: number;
  bank?: import('./bank').Bank;
  visible: boolean;
  lift?: number;
  sweep?: boolean;
  gap?: number;
};

export function studio(host: HTMLElement, onResize: () => void) {
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-250, 250, 250, -250, 0.1, 1800);
  const target = new T.Vector3(),
    ray = new T.Raycaster();
  const floor = new T.Plane(new T.Vector3(0, 0, 1), 0);
  const capacity = SIZE * SIZE + Spill.capacity;
  const renderer = new T.WebGLRenderer({ alpha: true, antialias: false, depth: true });
  host.prepend(renderer.domElement);
  const geo = new T.BufferGeometry();
  const surface = new Float32Array(SIZE * SIZE);
  const xyz = new Float32Array(capacity * 3);
  const slope = new T.BufferAttribute(new Float32Array(capacity * 2), 2).setUsage(T.StreamDrawUsage);
  geo.setAttribute('slope', slope);
  const attr = new T.BufferAttribute(xyz, 3).setUsage(T.StreamDrawUsage);
  geo.setAttribute('position', attr);
  const tint = new T.BufferAttribute(new Uint8Array(capacity), 1).setUsage(T.StreamDrawUsage);
  geo.setAttribute('tint', tint);
  const uniforms = {
    colors: { value: flavors.map((f) => new T.Color(f[1])) },
    accents: { value: flavors.map((f) => new T.Color(f[2])) },
    specks: { value: flavors.map((f) => f[3]) },
    zoom: { value: 1 },
    scale: { value: 1 },
    base: { value: new T.Color() },
    seed: { value: 0 },
    accent: { value: new T.Color() },
    fleck: { value: 0.95 },
    // Center, radius and strength of the ripple through the settled sugar.
    wave: { value: new T.Vector4(0, 0, 0, 0) },
    glow: { value: new T.Color() },
  };
  const resolution = new Resolution();
  function resize() {
    const s = resolution.size;
    renderer.setSize(s, s, false);
    uniforms.scale.value = s / SIZE;
    onResize();
  }
  new ResizeObserver(() => {
    resolution.reset(host.clientWidth, devicePixelRatio);
    resize();
  }).observe(host);
  renderer.domElement.addEventListener('webglcontextrestored', onResize);
  // Thin overlapping shadow splats only on high ridges. The crystal pass
  // still draws every grain. Combine the omitted splats' opacity below.
  const shadowGeo = new T.BufferGeometry();
  const centers = new T.BufferAttribute(
    new Float32Array((Math.ceil(SIZE / 4) * SIZE + Spill.capacity) * 3),
    3,
  ).setUsage(T.StreamDrawUsage);
  shadowGeo.setAttribute('position', centers);
  for (const shadow of [true, false]) {
    const material = new T.ShaderMaterial({
      uniforms,
      // Opaque crystals populate depth first. Project all shadow splats
      // onto the far plane so covered fragments fail early depth testing.
      transparent: shadow,
      blending: shadow ? T.NormalBlending : T.NoBlending,
      depthWrite: !shadow,
      depthTest: true,
      vertexShader: `
 attribute float tint;
 uniform vec3 colors[${flavors.length}],accents[${flavors.length}];
 uniform float specks[${flavors.length}];
 uniform vec3 base,accent; uniform float fleck;
 varying vec3 crystal;
 attribute vec2 slope; uniform float scale,seed,zoom;
 varying float grain;
 varying float light;
 uniform vec4 wave; uniform vec3 glow;
 float rand(vec2 p){
 vec3 q=fract(p.xyx * vec3(.1031,.1030,.0973)+seed);
 q+=dot(q,q.yzx+33.33);
 return fract((q.x+q.y)*q.z);
 }
 void main(){
 vec2 p=position.xy;
 grain=rand(p);
 if(tint>0.5){
    int i=int(tint)-1;
    crystal=mix(colors[i],accents[i],smoothstep(specks[i],1.,grain));
 }else crystal=mix(base,accent,smoothstep(fleck,1.,grain));
 float h=position.z;
 vec3 normal=normalize(vec3(-slope,1.));
 float diffuse=max(0.,dot(normal,normalize(vec3(-.91,-.44,.52))));
 light=(.42+1.1*diffuse)*(.77+.23*smoothstep(.1,4.,h));
 // Hop and catch the light as one ring passes. The simulation is untouched.
 float ring=0.;
 if(wave.w>0.){
    float edge=(distance(p,wave.xy)-wave.z)/30.;
    ring=wave.w*exp(-edge*edge);
    crystal=mix(crystal,glow,min(.8,ring*(.35+.55*grain)));
    light*=1.+ring*.75;
    ${shadow ? '' : 'h+=ring*(3.+13.*grain*grain);'}
 }
 vec2 jitter=vec2(grain,rand(p.yx))-.5;
 vec2 pos=p+jitter*.86;
 ${shadow ? 'pos+=vec2(.95,-.48)*h;light=h;' : ''}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,${shadow ? '0.' : 'h'},1.);
 ${shadow ? 'gl_Position.z=gl_Position.w;' : ''}
 gl_PointSize=scale*zoom*${shadow ? '(4.1+min(h,20.)*.48)' : '(1.8+grain*.69)*(1.+ring*.45)'};
 }`,
      fragmentShader: `
 varying vec3 crystal;
 varying float grain,light;
 ${shadow ? 'uniform vec3 base;' : ''}
 void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float d=dot(p,p);
 ${shadow ? '' : 'd=max(d,.82*abs(p.x+p.y*.44)); if(d>1.)discard;'}
 ${
   shadow
     ? `float a=.22*max(0.,1.-d);
    if(light>=7.)a*=2.-a;
    if(light>=15.)a*=2.-a;
    // Light through the sugar carries some of its flavor into the shade.
    gl_FragColor=vec4(mix(vec3(.22,.112,.056),base*.42,.38),a);`
     : `
 float crown=sqrt(max(0.,1.-d));
 vec3 facet=normalize(vec3(p,crown));
 float g=max(0.,dot(facet,normalize(vec3(-.36,-.4,1.))));
 float g2=g*g, g4=g2*g2, g8=g4*g4;
 float glint=g8*g8*g2;
 float rim=.64+.36*crown;
 float shine=glint*(.04+grain*grain*.28)*light;
 vec3 color=crystal*(.60+grain*.70)*light*rim*(1.-.23*(p.y+p.x));
 gl_FragColor=vec4(color+vec3(shine),1.);
 #include <colorspace_fragment>
 `
 }
 }`,
    });
    const points = new T.Points(shadow ? shadowGeo : geo, material);
    points.frustumCulled = false;
    points.renderOrder = shadow ? 0 : 1;
    scene.add(points);
  }
  // Three consumes these ranges on upload. Reuse their storage across frames.
  function dynamicRange(attribute: T.BufferAttribute) {
    const range = { start: 0, count: 0 };
    return (count: number) => {
      attribute.clearUpdateRanges();
      if (!count) return;
      range.count = count;
      attribute.updateRanges.push(range);
      attribute.needsUpdate = true;
    };
  }
  const uploadShadows = dynamicRange(centers),
    uploadPositions = dynamicRange(attr),
    uploadTint = dynamicRange(tint),
    uploadSlope = dynamicRange(slope);
  const tool = ruler(),
    shade = new T.Mesh(
      tool.geometry,
      new T.MeshBasicMaterial({ color: 0x361b11, transparent: true, opacity: 0.17 }),
    );
  tool.material.transparent = true;
  tool.material.opacity = 0.9;
  tool.material.depthTest = shade.material.depthTest = false;
  tool.material.depthWrite = shade.material.depthWrite = false;
  tool.renderOrder = 3;
  shade.renderOrder = 2;
  scene.add(tool, shade);
  let lastTilt = NaN;
  let lastRoll = NaN;

  let topRow = 0,
    bottomRow = -1,
    minX = 0,
    maxX = 0;
  function bladeSurface(h: Float32Array, pose: BladePose | undefined, c: number, s: number) {
    // Include the blade load in the same surface as the stationary ridges
    // so its normals, contact shadow and highlights agree at intersections.
    bottomRow = -1;
    if (!pose || pose.radius <= 0) return h;
    const { radius: r, x, y, lean, travel } = pose;
    surface.set(h);
    // Before contact the pile slopes down on both sides. As the long
    // edge advances it compresses the rear slope into the front one.
    const back = Math.min(0.95, (pose.gap ?? 0) / r);
    const face = 2.3 - back;
    const inv = 1 / r,
      frontScale = (2.3 * inv) / face,
      backScale = back ? (-2.3 * inv) / back : 0;
    // Project the support of the bank from blade coordinates onto the tray.
    // Along the ruler u is in [-0.3r, 4.8r], across it v is in [-back*r, face*r].
    const bank = pose.bank;
    const centerX = bank ? x + r * (2.25 * c - (1.15 - back) * s) : x;
    const centerY = bank ? y + r * (2.25 * s + (1.15 - back) * c) : y;
    const halfX = bank ? r * (2.55 * Math.abs(c) + 1.15 * Math.abs(s)) : 2.8 * r;
    const halfY = bank ? r * (2.55 * Math.abs(s) + 1.15 * Math.abs(c)) : 2.8 * r;
    const left = Math.max(0, Math.floor(centerX - halfX));
    const right = Math.min(SIZE - 1, Math.ceil(centerX + halfX));
    const bottom = Math.min(SIZE - 1, Math.ceil(centerY + halfY));
    topRow = Math.max(0, Math.floor(centerY - halfY));
    bottomRow = bottom;
    minX = left;
    maxX = right;
    for (let b = topRow; b <= bottom; b++) {
      for (let a = left; a <= right; a++) {
        const u = (a - x) * c + (b - y) * s;
        if (bank) {
          const v = -(a - x) * s + (b - y) * c;
          if (v < -back * r) continue;
          const z = r * bank.sample(u * inv, v * (v < 0 ? backScale : frontScale));
          if (z <= 0) continue;
          const k = b * SIZE + a;
          surface[k] = Math.max(h[k], z);
          continue;
        }
        if (u > 1) continue;
        const v = -(a - x) * s + (b - y) * c - lean * u * 0.27;
        const ridge = 1.03 * r - Math.hypot((u + r * 0.69) * 0.61, v * 1.1);
        if (ridge <= 0) continue;
        const k = b * SIZE + a;
        const ripple = 0.36 * Math.sin(0.7 * u + 0.3 * v + travel * 0.23);
        surface[k] = Math.max(h[k], ridge + ripple);
      }
    }
    return surface;
  }
  const gradients = slope.array,
    pigment = tint.array,
    shadows = centers.array;
  // Non-paint modes share an all-zero tint attribute. Only upload it
  // once when leaving a multicolour drawing, never per quiz frame.
  let painted = false;
  function updateParticles(
    h: Float32Array,
    field: Float32Array,
    paint?: { tints: Uint8Array; tint: number },
    spill?: Spill,
    occupied?: import('./sand').Occupied,
  ) {
    let n = 0,
      ns = 0;
    let q = 0;
    for (let b = 0; b < SIZE; b++) {
      const row = b * SIZE;
      // Skip only runs of empty cells. Keep the exact source order and
      // read both sides of every occupied cell for the normal.
      let first = occupied?.left[b] ?? 0,
        end = (occupied?.right[b] ?? SIZE - 1) + 1;
      if (b >= topRow && b <= bottomRow) {
        first = Math.min(first, minX);
        end = Math.max(end, maxX + 1);
      }
      while (first < end && field[row + first] <= 0.12) first++;
      while (end > first && field[row + end - 1] <= 0.12) end--;
      for (let a = first; a < end; a++) {
        const i = row + a;
        const z = field[i];
        if (z <= 0.12) continue;
        gradients[q++] = ((a < SIZE - 1 ? field[i + 1] : z) - (a ? field[i - 1] : z)) * 0.5;
        gradients[q++] = ((b < SIZE - 1 ? field[i + SIZE] : z) - (b ? field[i - SIZE] : z)) * 0.5;
        if (((a + 2 * b) & 3) === 0 && (z < 7 || ((b & 1) === 0 && (z < 15 || (b & 3) === 0)))) {
          shadows[ns++] = a;
          shadows[ns++] = SIZE - b;
          shadows[ns++] = Math.min(z, 54);
        }
        if (paint) pigment[n / 3] = z > h[i] ? paint.tint : paint.tints[i];
        xyz[n++] = a;
        xyz[n++] = SIZE - b;
        xyz[n++] = Math.min(z, 54);
      }
    }
    if (spill)
      for (let i = 0; i < spill.count; i++) {
        gradients[q++] = Math.sin(spill.x[i]) * 0.5;
        gradients[q++] = Math.cos(spill.y[i]) * 0.5;
        pigment[n / 3] = 0;
        shadows[ns++] = xyz[n++] = spill.x[i];
        shadows[ns++] = xyz[n++] = SIZE - spill.y[i];
        shadows[ns++] = xyz[n++] = spill.z[i];
      }
    uploadShadows(ns);
    if (paint) uploadTint(n / 3);
    else if (painted) {
      pigment.fill(0);
      uploadTint(pigment.length);
    }
    painted = !!paint;
    uploadSlope(q);
    uploadPositions(n);
    shadowGeo.setDrawRange(0, ns / 3);
    geo.setDrawRange(0, n / 3);
  }

  return {
    canvas: renderer.domElement,
    point(x: number, y: number) {
      ray.setFromCamera(new T.Vector2(2 * x - 1, 1 - 2 * y), camera);
      const p = ray.ray.intersectPlane(floor, new T.Vector3())!;
      return { x: p.x, y: SIZE - p.y };
    },
    sample(seconds: number) {
      if (resolution.sample(seconds)) resize();
    },
    idle() {
      resolution.skip();
    },
    flavor(color: string, accent: string, fleck: number) {
      uniforms.accent.value.set(accent);
      uniforms.fleck.value = fleck;
      uniforms.base.value.set(color);
      uniforms.seed.value = Math.random();
    },
    ripple(x: number, y: number, radius: number, strength: number, color: string) {
      uniforms.wave.value.set(x, SIZE - y, radius, strength);
      uniforms.glow.value.set(color);
    },
    draw(
      h: Float32Array,
      pose?: BladePose,
      paint?: { tints: Uint8Array; tint: number },
      shot?: Lens,
      spill?: Spill,
      occupied?: import('./sand').Occupied,
    ) {
      const tilt = shot?.tilt ?? 0;
      const roll = shot?.roll ?? 0;
      const focusX = shot?.x ?? SIZE / 2;
      const focusY = SIZE - (shot?.y ?? SIZE / 2);
      if (lastTilt !== tilt || lastRoll !== roll || target.x !== focusX || target.y !== focusY) {
        target.set(focusX, focusY, 0);
        camera.position.set(focusX, focusY - 800 * Math.sin(tilt), 800 * Math.cos(tilt));
        camera.lookAt(target);
        camera.rotateZ(roll);
        lastTilt = tilt;
        lastRoll = roll;
      }
      const zoom = shot?.zoom ?? 1;
      if (camera.zoom !== zoom) {
        camera.zoom = uniforms.zoom.value = zoom;
        camera.updateProjectionMatrix();
      }
      const {
        x,
        y,
        angle,
        visible,
        sweep = false,
        lift = 0,
      } = pose ?? { x: 0, y: 0, radius: 0, angle: 0, lean: 0, travel: 0, visible: false };

      const c = Math.cos(angle),
        s = Math.sin(angle);
      updateParticles(h, bladeSurface(h, pose, c, s), paint, spill, occupied);
      tool.visible = shade.visible = visible;
      tool.scale.set(sweep ? SIZE + 30 : 248, sweep ? 40 : 33, 1);
      tool.rotation.z = sweep ? 0 : -angle;
      const offset = pose?.bank ? 16.5 + (pose.gap ?? 0) : 0;
      tool.position.set(
        sweep ? SIZE / 2 : x + c * 124 + s * offset,
        SIZE - (sweep ? y - 20 : y + s * 124 - c * offset),
        0,
      );
      shade.scale.copy(tool.scale);
      shade.rotation.copy(tool.rotation);

      shade.material.opacity = 0.17 - lift * 0.09;
      shade.position.set(tool.position.x + 3 + lift * 4, tool.position.y - 5 - lift * 7, 2);
      renderer.render(scene, camera);
    },
  };
}
