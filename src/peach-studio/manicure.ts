import * as T from 'three';
import { dot, random, surface } from './art';
import { nailWidth, brushRadius, type StrokePoint } from './design';

export type Finish = 'gel' | 'liner' | 'french' | 'pearl' | 'ribbon';

// Both surfaces use the same projected coordinates as the player's artwork.
function curvedSurface(finger: boolean) {
  const geo = new T.PlaneGeometry(2, 2, finger ? 64 : 36, finger ? 128 : 72);
  const { position, uv } = geo.attributes;
  if (!finger) geo.setAttribute('studioUV', uv.clone());
  for (let i = 0; i < position.count; i++) {
    const u = position.getX(i),
      v = position.getY(i);
    const y = finger
      ? 80 + ((1 - v) / 2) ** 1.5 * 2360
      : 600 - 416 * Math.sin((v * Math.PI) / 2);
    const width = finger
      ? (280 + Math.min(48, y * 0.038)) *
        Math.sqrt(1 - Math.max(0, (400 - y) / 320) ** 2)
      : nailWidth(y);
    const x = u * width;
    const z = finger
      ? -145 +
        137 *
          Math.sqrt(
            Math.max(
              0,
              1 -
                (x / (280 + Math.min(48, y * 0.038))) ** 2 -
                Math.max(0, (400 - y) / 320) ** 2,
            ),
          )
      : 4 + (1 - u * u) * 54 * (width / 230) ** 2 - 8 * (x / 230) ** 8;
    position.setXYZ(i, x, 600 - y, z);
    uv.setXY(i, 0.5 + x / (finger ? 680 : 600), 1 - y / (finger ? 2440 : 1200));
  }
  geo.computeVertexNormals();
  return geo;
}

function skinMap() {
  const c = surface(680, 2440);
  const skin = c.createLinearGradient(0, 0, 680, 0);
  ['#aa6451', '#e5a58e', '#f6bfa6', '#e7a58c', '#a75d4f'].forEach((s, i) =>
    skin.addColorStop(i / 4, s),
  );
  c.fillStyle = skin;
  c.fillRect(0, 0, 680, 2440);
  c.beginPath();
  for (let y = 184; y <= 1016; y += 2) c.lineTo(340 + nailWidth(y), y);
  for (let y = 1016; y >= 184; y -= 2) c.lineTo(340 - nailWidth(y), y);
  c.closePath();
  c.shadowBlur = 34;
  c.shadowColor = '#842e2a';
  c.shadowOffsetY = 10;
  c.fillStyle = '#b66d60';
  c.fill();
  c.shadowBlur = c.shadowOffsetY = 0;
  c.lineWidth = 12;
  c.strokeStyle = '#ffc5adbb';
  c.stroke();
  c.lineWidth = 5;
  c.strokeStyle = '#934a4266';
  c.stroke();
  for (let i = 0; i < 38; i++) {
    const y = 1250 + random(180),
      dx = random(150);
    c.beginPath();
    c.moveTo(80 + dx, y);
    c.bezierCurveTo(290, y - 48, 400, y + 20, 600 - random(180), y - 30);
    c.strokeStyle = '#92493a18';
    c.lineWidth = random(4);
    c.stroke();
  }
  const pixels = c.getImageData(0, 0, 680, 2440);
  for (let i = 0; i < pixels.data.length; i += 4) {
    const grain = random(14) - 7;
    for (let j = 0; j < 3; j++) pixels.data[i + j] += grain;
  }
  c.putImageData(pixels, 0, 0);
  const map = new T.CanvasTexture(c.canvas);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}

// With a fixed orthographic view and a nonmetallic clearcoat, reflected light
// is affine in the pigment. Sample the black and white endpoints once per pose.
function studioLight(geometry: T.BufferGeometry, sun: T.DirectionalLight) {
  const studio = new T.Scene();
  const lens = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5000);
  lens.position.z = 3000;
  const material = new T.MeshPhysicalMaterial({
    roughness: 0.38,
    clearcoat: 0.56,
    clearcoatRoughness: 0.23,
    specularIntensity: 0.25,
    envMapIntensity: 0.52,
  });
  const surface = new T.Mesh(geometry, material);
  studio.add(surface, sun.clone());
  material.onBeforeCompile = (shader) => {
    shader.vertexShader =
      'attribute vec2 studioUV;\n' +
      shader.vertexShader.replace(
        '#include <project_vertex>',
        `
      #include <project_vertex>
      gl_Position=vec4(studioUV*2.-1.,0.,1.);
    `,
      );
    // Store highlights above 1.0 with extra precision near black.
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      outgoingLight=sqrt(max(outgoingLight,vec3(0.)))*.5;
      #include <opaque_fragment>
    `,
    );
  };
  const target = () =>
    new T.WebGLRenderTarget(192, 288, { depthBuffer: false });
  const black = target(),
    white = target();
  function prepare(
    renderer: T.WebGLRenderer,
    environment: T.Texture,
    angle: number,
  ) {
    const previous = renderer.getRenderTarget();
    studio.environment = environment;
    surface.rotation.z = angle;
    try {
      for (const layer of [black, white]) {
        material.color.set(layer === black ? 0x000000 : 0xdadada);
        renderer.setRenderTarget(layer);
        renderer.render(studio, lens);
      }
    } finally {
      renderer.setRenderTarget(previous);
    }
  }
  return { prepare, black, white };
}

export function manicure(
  stage: T.Group,
  map: T.Texture,
  sun: T.DirectionalLight,
) {
  const finger = new T.Mesh(
    curvedSurface(true),
    new T.MeshStandardMaterial({
      map: skinMap(),
      roughness: 0.86,
      color: 0xd0cecd,
    }),
  );
  // Light scatters through skin where the finger turns away from the camera.
  finger.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <opaque_fragment>',
      `
      float turn=1.-clamp(normal.z,0.,1.);
      outgoingLight=mix(outgoingLight,outgoingLight*vec3(1.12,.93,.90),smoothstep(.05,.6,turn));
      outgoingLight+=vec3(.15,.045,.035)*turn*turn;
      #include <opaque_fragment>
    `,
    );
  };
  const nail = curvedSurface(false);
  const lighting = studioLight(nail, sun);
  const lacquer = new T.Mesh(nail, new T.MeshBasicMaterial({ map }));
  const contact = new T.Vector4(0, 0, 0, 0);
  const sweep = { value: 0 };
  const coating = new T.Vector2(-1, 0);
  const strip = surface(512, 1);
  const gel = new T.CanvasTexture(strip.canvas);
  gel.colorSpace = T.SRGBColorSpace;
  gel.generateMipmaps = false;
  gel.minFilter = T.LinearFilter;
  const sky = surface(600, 1200);
  const starGel = new T.CanvasTexture(sky.canvas);
  starGel.colorSpace = T.SRGBColorSpace;
  const activeGel = { value: gel };
  const patterned = { value: false };
  function tint(colors: string[], pattern?: CanvasPattern) {
    patterned.value = !!pattern;
    activeGel.value = pattern ? starGel : gel;
    if (pattern) {
      sky.fillStyle = pattern;
      sky.fillRect(0, 0, 600, 1200);
      starGel.needsUpdate = true;
      return;
    }
    const gradient = strip.createLinearGradient(0, 0, 512, 0);
    gradient.addColorStop(0, colors[0]);
    gradient.addColorStop(0.62, colors[1]);
    gradient.addColorStop(1, colors[2]);
    strip.fillStyle = gradient;
    strip.fillRect(0, 0, 512, 1);
    gel.needsUpdate = true;
  }
  lacquer.material.onBeforeCompile = (shader) => {
    shader.uniforms.darkEnd = { value: lighting.black.texture };
    shader.uniforms.lightEnd = { value: lighting.white.texture };
    shader.vertexShader =
      'attribute vec2 studioUV; varying vec2 studioPoint;\n' +
      shader.vertexShader.replace(
        '#include <begin_vertex>',
        `
      #include <begin_vertex>
      studioPoint=studioUV;
    `,
      );
    shader.uniforms.coating = { value: coating };
    shader.uniforms.gel = activeGel;
    shader.uniforms.patterned = patterned;
    shader.uniforms.contact = { value: contact };
    shader.uniforms.sweep = sweep;
    shader.fragmentShader =
      'varying vec2 studioPoint; uniform sampler2D darkEnd,lightEnd; uniform vec4 contact; uniform float sweep; uniform vec2 coating; uniform sampler2D gel; uniform bool patterned;\n' +
      shader.fragmentShader
        .replace(
          '#include <map_fragment>',
          `
      #include <map_fragment>
      float gelEdge=99.;
      if(coating.x>=0.){
        vec2 pixel=vec2(vMapUv.x*600.,(1.-vMapUv.y)*1200.);
        // Rounded leading corners; the lower end extends beyond the nail.
        float cx=64.+118.*coating.x;
        // A loaded brush leaves a slightly uneven bead on each side.
        float lane=coating.x;
        float wave=5.*sin(pixel.y/124.+lane*1.7)+1.6*sin(pixel.y/57.+lane*4.1);
        float last=5.*sin(pixel.y/124.+(lane-1.)*1.7)+1.6*sin(pixel.y/57.+(lane-1.)*4.1);
        float comb=1.4*sin(pixel.x/6.7)+.8*sin(pixel.x/3.1);
        vec2 q=vec2(abs(pixel.x-cx)-38.-wave,coating.y+11.+comb-pixel.y);
        float edge=length(max(q,0.))+min(max(q.x,q.y),0.)-36.;
        gelEdge=edge;
        if(coating.x>0.){
          float laid=pixel.x-(cx-44.+last);
          // Wet lanes flow together, leaving a rim only on the open side.
          gelEdge=-12.*log(exp(-clamp(edge,-90.,90.)/12.)+exp(-clamp(laid,-90.,90.)/12.));
          edge=min(edge,laid);
        }
        float aa=max(.5,fwidth(pixel.x)*.5);
        vec2 axis=vec2(360.,800.);
        float u=dot(pixel-vec2(120.,200.),axis)/dot(axis,axis);
        vec2 gelUV = patterned ? vMapUv : vec2(u,.5);
        diffuseColor.rgb=mix(diffuse*texture2D(gel,gelUV).rgb,diffuseColor.rgb,smoothstep(-aa,aa,edge));
      }
      `,
        )
        .replace(
          '#include <opaque_fragment>',
          `
      vec3 dark=texture2D(darkEnd,studioPoint).rgb;
      vec3 light=texture2D(lightEnd,studioPoint).rgb;
      outgoingLight=4.*mix(dark*dark,light*light,diffuseColor.rgb);
      vec2 p=(vMapUv-.5)*vec2(600.,1200.);
      // Long softbox reflections narrow at the tip and cuticle.
      if(gelEdge<30.){
        // Surface tension gathers gel into a thick, lit rim before it levels.
        float bead=(gelEdge+11.)/5.5,fold=(gelEdge+3.)/3.5;
        outgoingLight*=1.-.2*exp(-fold*fold)-.16*smoothstep(0.,1.,gelEdge)*exp(-max(gelEdge,0.)/6.);
        outgoingLight+=vec3(1.,.97,1.)*.2*exp(-bead*bead);
      }
      float bow=p.y*p.y/160000.;
      float strip=p.x+144.-bow*60.-sweep*72.;
      float glow=exp(-strip*strip/820.)*smoothstep(-146.,68.,p.y)*(1.-smoothstep(218.,342.,p.y));
      float core=(1.-smoothstep(4.,12.,abs(strip)))*smoothstep(-61.,-17.,p.y)*(1.-smoothstep(192.,238.,p.y));
      float edge=p.x-169.+bow*69.-sweep*31.;
      float rim=exp(-edge*edge/53.)*smoothstep(-280.,-180.,p.y)*(1.-smoothstep(-32.,49.,p.y));
      outgoingLight+=vec3(.99,.95,1.)*(.21*glow+.49*core+.28*rim+.08*bow);
      if(contact.z>0.){
        vec2 delta=p-contact.xy-vec2(7.,-11.);
        vec2 along=vec2(-sin(contact.w),cos(contact.w));
        vec2 q=vec2(dot(delta,along.yx*vec2(1.,-1.)),dot(delta,along));
        vec2 soft=(q-vec2(6.,55.))/vec2(contact.z+28.,108.);
        vec2 tip=q/vec2(contact.z+6.,19.);
        outgoingLight*=1.-.32*exp(-dot(soft,soft))-.40*exp(-dot(tip,tip));
      }
      #include <opaque_fragment>
    `,
        );
  };
  const hand = new T.Group();
  lacquer.layers.set(1);
  hand.add(finger, lacquer);
  stage.add(hand);
  return { hand, contact, sweep, coating, tint, lighting };
}

export function naturalNail(c: CanvasRenderingContext2D) {
  const bed = c.createRadialGradient(280, 575, 40, 300, 620, 428);
  bed.addColorStop(0, '#eea8a4');
  bed.addColorStop(0.75, '#f4c4b8');
  bed.addColorStop(1, '#ffd6c5');
  c.fillStyle = bed;
  c.fillRect(0, 0, 600, 1200);
  c.fillStyle = '#fffae880';
  c.beginPath();
  c.moveTo(0, 0);
  c.lineTo(600, 0);
  c.lineTo(600, 440);
  c.quadraticCurveTo(300, 137, 0, 440);
  c.fill();
  c.fillStyle = '#fff3e966';
  c.beginPath();
  c.ellipse(300, 1033, 141, 93, 0, 0, 7);
  c.fill();
}

export function ribbonY(x: number, center: number, slope: number) {
  const u = (x - 300) / 300;
  return center + slope * (144 * u + 64 * Math.sin(Math.PI * 1.55 * u));
}

export function drawRibbon(base: CanvasRenderingContext2D, center: number, slope: number, color: string) {
  base.save();
  const curve = new Path2D();
  for (let i = -50; i <= 650; i += 4) curve.lineTo(i, ribbonY(i, center, slope));
  const gold = base.createLinearGradient(55, 0, 545, 0);
  ['#af692c', '#fff6ba', '#e4a657', '#fff6ce', '#b7752a'].forEach(
    (color, i) => gold.addColorStop(i / 4, color));
  base.lineJoin = 'round';
  base.strokeStyle = gold;
  base.lineWidth = 94;
  base.stroke(curve);
  base.strokeStyle = color;
  base.lineWidth = 74;
  base.stroke(curve);
  base.translate(0, 78);
  base.strokeStyle = gold;
  base.lineWidth = 9;
  base.stroke(curve);
  base.restore();
}

export function decorate(
  c: CanvasRenderingContext2D,
  from: StrokePoint,
  to: StrokePoint,
  color: string,
  finish: Finish,
) {
  if (finish === 'ribbon') {
    const slope = Math.max(-1, Math.min(1, (to.x - 300) / 130));
    drawRibbon(c, Math.max(340, Math.min(800, to.y)), slope, color);
  } else if (finish === 'pearl') {
    const { x, y } = to;
    c.save();
    c.shadowColor = '#4a192997';
    c.shadowBlur = 8;
    c.shadowOffsetY = 6;
    dot(c, x, y, 32, '#b67b40');
    c.restore();
    dot(c, x, y, 30, '#ffe9a6');
    const g = c.createRadialGradient(x - 11, y - 13, 1, x, y, 28);
    g.addColorStop(0, '#fff');
    g.addColorStop(0.36, '#fff4e6');
    g.addColorStop(0.88, color);
    g.addColorStop(1, '#883e55');
    c.fillStyle = g;
    c.beginPath();
    c.arc(x, y, 27, 0, 7);
    c.fill();
  } else if (finish === 'french') {
    const depth = Math.min(540, Math.max(245, to.y));
    c.fillStyle = color;
    c.beginPath();
    c.moveTo(0, 0);
    c.lineTo(600, 0);
    c.lineTo(600, depth + 175);
    c.quadraticCurveTo(300, depth - 175, 0, depth + 175);
    c.fill();
  } else {
    const start = brushRadius(finish === 'liner', from.pressure);
    const end = brushRadius(finish === 'liner', to.pressure);
    const dx = to.x - from.x, dy = to.y - from.y;
    const distance = Math.hypot(dx, dy);
    // Each previous tip is already painted. A rapid pressure change can
    // put one tip entirely inside the other, leaving no tangent to draw.
    if (distance <= Math.abs(start - end)) {
      if (end >= start) dot(c, to.x, to.y, end, color);
      return;
    }
    const angle = Math.atan2(dy, dx);
    const spread = Math.acos((start - end) / distance);
    // Join the exposed arcs along their common external tangents.
    c.fillStyle = color;
    c.beginPath();
    c.arc(from.x, from.y, start, angle + spread, angle - spread);
    c.arc(to.x, to.y, end, angle - spread, angle + spread);
    c.closePath();
    c.fill();
  }
}
