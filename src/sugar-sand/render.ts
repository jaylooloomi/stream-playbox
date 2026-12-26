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
  bank?: boolean;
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
  const slope = new T.BufferAttribute(new Float32Array(capacity * 2), 2).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('slope', slope);
  const attr = new T.BufferAttribute(xyz, 3).setUsage(T.DynamicDrawUsage);
  geo.setAttribute('position', attr);
  const tint = new T.BufferAttribute(new Uint8Array(capacity), 1).setUsage(T.DynamicDrawUsage);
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
  // A soft shadow covers several neighboring grains. Use one in every
  // four grid cells and keep the entire surface for the crystal pass.
  const shadowGeo = new T.BufferGeometry();
  const centers = new T.BufferAttribute(
    new Float32Array((Math.ceil(SIZE / 4) * SIZE + Spill.capacity) * 3),
    3,
  ).setUsage(T.DynamicDrawUsage);
  shadowGeo.setAttribute('position', centers);
  for (const shadow of [true, false]) {
    const material = new T.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: !shadow,
      depthTest: !shadow,
      vertexShader: `
 attribute float tint;
 uniform vec3 colors[${flavors.length}],accents[${flavors.length}];
 uniform float specks[${flavors.length}];
 uniform vec3 base,accent; uniform float fleck;
 varying vec3 crystal;
 attribute vec2 slope; uniform float scale,seed,zoom;
 varying float grain;
 varying float light;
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
 light=(.34+1.19*diffuse)*(.77+.23*smoothstep(.1,4.,h));
 vec2 jitter=vec2(grain,rand(p.yx))-.5;
 vec2 pos=p+jitter*.86;
 ${shadow ? 'pos+=vec2(.95,-.48)*h;' : ''}
 gl_Position=projectionMatrix*modelViewMatrix*vec4(pos,${shadow ? '0.' : 'h'},1.);
 gl_PointSize=scale*zoom*${shadow ? '(4.1+min(h,20.)*.48)' : '(1.8+grain*.69)'};
 }`,
      fragmentShader: `
 varying vec3 crystal;
 varying float grain,light;
 void main(){
 vec2 p=gl_PointCoord*2.-1.;
 float d=dot(p,p);
 ${shadow ? '' : 'd=max(d,.82*abs(p.x+p.y*.44));'}
 if(d>1.)discard;
 ${
   shadow
     ? 'gl_FragColor=vec4(.22,.112,.056,.22*(1.-d));'
     : `
 float crown=sqrt(max(0.,1.-d));
 vec3 facet=normalize(vec3(p,crown));
 float glint=pow(max(0.,dot(facet,normalize(vec3(-.36,-.4,1.)))),18.);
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
    draw(
      h: Float32Array,
      pose?: BladePose,
      paint?: { tints: Uint8Array; tint: number },
      shot?: Lens,
      spill?: Spill,
    ) {
      const angleY = shot?.tilt ?? 0;
      target.set(shot?.x ?? 250, SIZE - (shot?.y ?? 250), 0);
      camera.position.copy(target);
      camera.position.y -= 800 * Math.sin(angleY);
      camera.position.z = 800 * Math.cos(angleY);
      camera.lookAt(target);
      camera.rotateZ(shot?.roll ?? 0);
      camera.zoom = uniforms.zoom.value = shot?.zoom ?? 1;
      camera.updateProjectionMatrix();
      const {
        x,
        y,
        radius: r,
        angle,
        lean,
        travel,
        visible,
        sweep = false,
        lift = 0,
      } = pose ?? { x: 0, y: 0, radius: 0, angle: 0, lean: 0, travel: 0, visible: false };
      let n = 0,
        ns = 0;
      const c = Math.cos(angle),
        s = Math.sin(angle);
      // Include the blade load in the same surface as the stationary ridges
      // so its normals, contact shadow and highlights agree at intersections.
      const field = r > 0 ? surface : h;
      if (r > 0) {
        surface.set(h);
        // Before contact the pile slopes down on both sides. As the long
        // edge advances it compresses the rear slope into the front one.
        const back = Math.min(0.95, (pose?.gap ?? 0) / r);
        const face = 1.9 - back;
        const span = Math.ceil((pose?.bank ? 5.1 : 2.8) * r);
        for (let b = Math.max(0, Math.floor(y) - span); b <= Math.min(SIZE - 1, Math.ceil(y) + span); b++) {
          for (let a = Math.max(0, Math.floor(x) - span); a <= Math.min(SIZE - 1, Math.ceil(x) + span); a++) {
            const u = (a - x) * c + (b - y) * s;
            if (pose?.bank) {
              const v = -(a - x) * s + (b - y) * c;
              if (v < -back * r) continue;
              const q = (u - 2.22 * r) / (2.45 * r);
              const z = r * (1 - q * q) - (v < 0 ? -v / back : v / face);
              if (z <= 0) continue;
              const k = b * SIZE + a;
              const ripple = Math.sin(u * 0.19 + v * 0.26 + travel * 0.08) * 0.5;
              surface[k] = Math.max(h[k], z + ripple);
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
      }
      for (let i = 0; i < field.length; i++) {
        const z = field[i];
        if (z <= 0.12) continue;
        const a = i % SIZE,
          b = (i / SIZE) | 0;
        const q = (n / 3) * 2;
        slope.array[q] = ((a < SIZE - 1 ? field[i + 1] : z) - (a ? field[i - 1] : z)) * 0.5;
        slope.array[q + 1] = ((field[i + SIZE] ?? z) - (field[i - SIZE] ?? z)) * 0.5;
        if (((a + 2 * b) & 3) === 0) {
          centers.array[ns++] = a;
          centers.array[ns++] = SIZE - b;
          centers.array[ns++] = Math.min(z, 54);
        }
        tint.array[n / 3] = paint ? (z > h[i] ? paint.tint : paint.tints[i]) : 0;
        xyz[n++] = a;
        xyz[n++] = SIZE - b;
        xyz[n++] = Math.min(z, 54);
      }
      if (spill)
        for (let i = 0; i < spill.count; i++) {
          const q = (n / 3) * 2;
          slope.array[q] = Math.sin(spill.x[i]) * 0.5;
          slope.array[q + 1] = Math.cos(spill.y[i]) * 0.5;
          tint.array[n / 3] = 0;
          centers.array[ns++] = xyz[n++] = spill.x[i];
          centers.array[ns++] = xyz[n++] = SIZE - spill.y[i];
          centers.array[ns++] = xyz[n++] = spill.z[i];
        }
      uploadShadows(ns);
      uploadTint(n / 3);
      uploadSlope((n / 3) * 2);
      uploadPositions(n);
      shadowGeo.setDrawRange(0, ns / 3);
      geo.setDrawRange(0, n / 3);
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
