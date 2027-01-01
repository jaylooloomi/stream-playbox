import { arcana, rune } from './arcana';
import { boardGeometry } from './boardGeometry';
import { impactSound } from './impact';
import { choreography } from './motion';
import { fracture } from './fracture';
import { backdrop } from './backdrop';
import * as T from 'three';
import type { Chess, Move, Square, Piece } from 'chess.js';
import {
  sculpt,
  rest,
  part,
  stone,
  gold,
  ice,
  lava,
  cube,
  diamond,
  tube,
  voidMat,
} from './statues';
const V = T.Vector3,
  pi = Math.PI;
const at = (sq: string) =>
  new V(sq.charCodeAt(0) - 100.5, 0, 4.5 - Number(sq[1]));
const ease = (v: number) => T.MathUtils.smoothstep(v, 0, 1);

const seal = new T.RingGeometry(0.392, 0.456, 40);
const dot = new T.CircleGeometry(0.14, 24);
const shade = new T.MeshBasicMaterial({
  color: 0x010417,
  transparent: true,
  opacity: 0.31,
  depthWrite: false,
});
const warn = new T.MeshBasicMaterial({ color: 0xff3838 });
const amber = new T.MeshBasicMaterial({ color: 0xffc94f });
function marble() {
  const image = document.createElement('canvas');
  image.width = image.height = 256;
  const ctx = image.getContext('2d')!,
    pixels = ctx.createImageData(256, 256);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x++) {
      const phase =
        x * 0.062 +
        y * 0.034 +
        Math.sin(x * 0.04 + y * 0.077) * 0.53 +
        Math.sin(y * 0.16 + x * 0.14) * 0.12;
      const vein = Math.abs(Math.sin(phase + Math.random() * 0.083));
      const n =
        220 +
        Math.random() * 19 +
        10 * Math.sin(phase * 0.78) -
        28 * Math.exp(-vein * 14);
      pixels.data.set([n, n, n, 255], 4 * (256 * y + x));
    }
  ctx.putImageData(pixels, 0, 0);
  ctx.strokeStyle = '#35231966';
  ctx.strokeRect(1, 1, 254, 254);
  ctx.strokeStyle = '#fff8cf55';
  ctx.strokeRect(3, 3, 250, 250);
  const map = new T.CanvasTexture(image);
  map.colorSpace = T.SRGBColorSpace;
  return map;
}
export function arena(canvas: HTMLCanvasElement, pick: (s: Square) => void) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
  renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(30, 1, 0.08, 100);
  const surroundings = backdrop();
  scene.add(surroundings.group);
  const display = new T.Group();
  let zoomFactor = 1;
  let model: ReturnType<typeof sculpt> | null = null,
    spin = 0.24;
  let conceptAngle = spin;
  const key = new T.DirectionalLight(0xffe4bd, 2.15),
    rim = new T.DirectionalLight(0x98c7ff, 1.55);
  key.position.set(-4, 8, 5);
  rim.position.set(2, 3, -7);
  scene.add(key, rim, new T.HemisphereLight(0xe8edff, 0x775354, 1.04));
  const floor = new T.Group(),
    units = new T.Group(),
    fx = new T.Group();
  const tiles = [stone(0xae987d), stone(0x3a4758)],
    slate = stone(0x412322);
  const map = marble();
  for (const material of tiles) {
    material.map = map;
    material.roughness = 0.42;
  }
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.autoUpdate = false;
  renderer.shadowMap.type = T.PCFShadowMap;
  key.castShadow = true;
  key.shadow.mapSize.set(768, 768);
  Object.assign(key.shadow.camera, {
    left: -6.6,
    right: 6.6,
    top: 6.6,
    bottom: -6.6,
    near: 0.1,
    far: 24,
  });
  key.shadow.camera.updateProjectionMatrix();
  key.shadow.normalBias = 0.019;
  key.shadow.bias = -0.00035;

  part(floor, cube, voidMat, 0, -0.264, 0, 8.68, 0.34, 8.68);
  part(floor, cube, gold, 0, -0.253, 0, 8.72, 0.058, 8.72);
  part(floor, cube, slate, 0, -0.081, 0, 8.6, 0.14, 8.6);
  for (let i = 0; i < 4; i++) {
    const edge = new T.Group();
    edge.rotation.y = (i * pi) / 2;
    floor.add(edge);
    for (const z of [4.035, 4.25])
      part(edge, cube, gold, 0, 0, z, z * 2, 0.025, 0.026);
    for (let j = -7; j <= 7; j++)
      part(
        edge,
        diamond,
        gold,
        j * 0.5,
        0.001,
        4.143,
        j % 2 ? 0.164 : 0.068,
        0.039,
        j % 2 ? 0.134 : 0.06,
      );
    part(edge, diamond, gold, 4.14, 0.025, 4.14, 0.36, 0.19, 0.36);
    part(edge, diamond, i < 2 ? ice : lava, 4.14, 0.1, 4.14, 0.17, 0.096, 0.17);
  }
  const ray = new T.Raycaster(),
    picking = new Map<T.Object3D, Square>();
  const actors = new Map<string, ReturnType<typeof sculpt>>();
  for (let x = 0; x < 8; x++)
    for (let z = 0; z < 8; z++) {
      const sq = ('abcdefgh'[x] + (8 - z)) as Square;
      const tile = part(
        floor,
        cube,
        tiles[(x + z) % 2],
        x - 3.5,
        -0.041,
        z - 3.5,
        0.991,
        0.082,
        0.991,
      );
      picking.set(tile, sq);
    }
  // Batch identical stone components across the army; only transforms change during combat.
  // Keep engraving detail for close-ups, reduce the cost of sub-pixel trim at board scale.
  const distantSphere = new T.SphereGeometry(0.5, 7, 5);
  const distantCylinder = new T.CylinderGeometry(0.5, 0.5, 1, 8);
  const distantMaterials = new Map<
    T.MeshStandardMaterial,
    T.MeshPhongMaterial
  >();
  function distant(material: T.Material) {
    if (!(material instanceof T.MeshStandardMaterial)) return material;
    let simple = distantMaterials.get(material);
    if (!simple) {
      simple = new T.MeshPhongMaterial({
        color: material.color,
        side: material.side,
        shininess: material.metalness * 58 + 8,
        specular: material.metalness > 0.3 ? 0x765531 : 0x16131c,
      });
      distantMaterials.set(material, simple);
    }
    return simple;
  }
  const batches = new Map<string, T.InstancedMesh>();
  let previousDetail = false;
  const selectedRune = rune(0x43eaff),
    dangerRune = rune(0xff4038);
  const runeTile = new T.PlaneGeometry(1, 1);
  function draw(cameraOnly = false) {
    const distantView = camera.position.length() > 12;
    // The light is fixed in world space. Orbiting does not move the casters.
    renderer.shadowMap.needsUpdate =
      !cameraOnly || !!model || previousDetail !== distantView;
    previousDetail = distantView;
    for (const mesh of batches.values()) mesh.count = 0;
    for (const group of model ? [display] : [floor, units, fx]) {
      group.updateMatrixWorld();
      group.traverseVisible((o) => {
        if (!(o instanceof T.Mesh)) return;
        let geo = o.geometry,
          mat = o.material;
        const far = group === units && distantView;
        if (far) {
          if (o.userData.fine) return;
          if (geo instanceof T.TubeGeometry && geo.parameters.radius < 0.01)
            return;
          if (geo instanceof T.SphereGeometry) {
            if (Math.max(o.scale.x, o.scale.y, o.scale.z) < 0.038) return;
            geo = distantSphere;
          } else if (geo === tube) geo = distantCylinder;
          if (o.material !== shade && geo.getAttribute('position').count > 80) {
            geo = boardGeometry(geo);
            if (!geo.index?.count) return;
          }
          mat = distant(mat);
        }
        const id = geo.id + '-' + mat.id + (group === floor ? 'tile' : 'unit');
        let mesh = batches.get(id);
        if (!mesh) {
          mesh = new T.InstancedMesh(
            geo,
            mat,
            o.userData.fine !== undefined ? 16 : 512,
          );
          mesh.count = 0;
          mesh.frustumCulled = false;
          mesh.receiveShadow = true;
          mesh.castShadow = group !== floor && o.material !== shade;
          batches.set(id, mesh);
          scene.add(mesh);
        }
        mesh.setMatrixAt(mesh.count++, o.matrixWorld);
      });
    }
    for (const mesh of batches.values()) {
      mesh.visible = mesh.count > 0;
      if (!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16);
      mesh.instanceMatrix.needsUpdate = true;
    }
    surroundings.group.visible = !model;
    surroundings.orient(camera);
    renderer.render(scene, camera);
  }
  const portrait = () => canvas.clientWidth <= canvas.clientHeight * 0.8;
  const defaultAngle = () => (portrait() ? 0 : 1.28);
  const defaultPitch = () => (portrait() ? 0.99 : 0.46);
  let adjusted = false;
  let high = false,
    angle = defaultAngle(),
    elevation = defaultPitch(),
    scale = 1;
  const center = new V(0, 0.18, 0);

  // Solve the perspective bounds of the board corners and tallest pieces.
  // Leave room above and below for the fixed controls.
  function fitDistance(ratio: number) {
    const tan = Math.tan(T.MathUtils.degToRad(camera.fov / 2));
    const sin = Math.sin(elevation),
      cos = Math.cos(elevation);
    // Bounds in normalized screen coordinates. On tall phones the toolbar
    // sits above the board, on portrait tablets it sits below instead.
    const top =
      ratio <= 0.6 ? 0.44 : ratio <= 0.8 ? 0.565 : ratio <= 1.1 ? 0.59 : 0.61;
    const bottom =
      ratio <= 0.6 ? 0.65 : ratio <= 0.8 ? 0.575 : ratio < 1.24 ? 0.68 : 0.71;
    let distance = 0;
    for (const x of [-1, 1])
      for (const z of [-1, 1]) {
        for (const [radius, height] of [
          [4.33, -0.22],
          [3.86, 1.52],
        ]) {
          const lateral = radius * (x * Math.cos(angle) - z * Math.sin(angle));
          const forward = radius * (x * Math.sin(angle) + z * Math.cos(angle));
          const y = height - center.y;
          const depth = forward * cos + y * sin;
          const vertical = y * cos - forward * sin;
          distance = Math.max(
            distance,
            depth +
              Math.abs(lateral) / (tan * ratio * (ratio <= 0.8 ? 0.94 : 0.837)),
            depth + Math.abs(vertical) / (tan * (vertical > 0 ? top : bottom)),
          );
        }
      }
    return distance;
  }
  function view(target = center, zoom = 0, side = 0) {
    const ratio = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.clearViewOffset();
    camera.aspect = ratio;

    if (model) {
      if (ratio >= 1.2 && zoomFactor === 1) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        camera.setViewOffset(w, h, -w * 0.016, h * 0.045, w, h);
      }
      if (ratio < 1.2 && zoomFactor === 1) {
        const w = canvas.clientWidth,
          h = canvas.clientHeight;
        camera.setViewOffset(w, h, 0, h < 660 ? 66 : 58, w, h);
      }
      model.root.rotation.y = spin;
      camera.position.set(
        0,
        0.81,
        Math.max(
          ratio < 1.2 && zoomFactor === 1
            ? Math.max(
                4.55,
                3.38 / (1 - 240 / Math.max(400, canvas.clientHeight)),
              )
            : canvas.clientHeight < 560
              ? 4.65
              : 4.12,
          2.66 / ratio,
        ) / zoomFactor,
      );
      camera.lookAt(0, 0.648 + (zoomFactor - 1) * 0.38, 0);
      camera.updateProjectionMatrix();
      return;
    }
    const pitch = T.MathUtils.lerp(elevation, 0.3, zoom);
    const yaw =
      angle + Math.atan2(Math.sin(side - angle), Math.cos(side - angle)) * zoom;
    const d = fitDistance(ratio) / scale;
    const distance = T.MathUtils.lerp(d, Math.max(4.55, 4.6 / ratio), zoom);
    const aim = target.clone();

    camera.position
      .set(
        Math.sin(yaw) * Math.cos(pitch),
        Math.sin(pitch),
        Math.cos(yaw) * Math.cos(pitch),
      )
      .multiplyScalar(distance)
      .add(aim);
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
  }
  let moving = false;
  let redrawStill: (() => void) | undefined;
  let landscape = canvas.clientWidth > canvas.clientHeight;
  new ResizeObserver(() => {
    if (canvas.clientWidth) {
      const wide = canvas.clientWidth > canvas.clientHeight;
      if (wide !== landscape) {
        scale = 1;
        landscape = wide;
      }
      if (!adjusted && !high) {
        angle = defaultAngle();
        elevation = defaultPitch();
      }
      renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
      if (redrawStill) redrawStill();
      else if (!moving && actors.size) {
        view();
        draw();
      }
    }
  }).observe(canvas);
  const legal = new Set<string>();
  const slots = new Map<string, ReturnType<typeof sculpt>[]>();
  function sync(game: Chess, selected: Square | null) {
    units.clear();
    fx.clear();
    actors.clear();
    for (const o of picking.keys()) if (o.parent !== floor) picking.delete(o);
    const used = new Map<string, number>();
    const last = game.history({ verbose: true }).at(-1);
    const moves = selected
      ? game.moves({ square: selected, verbose: true })
      : [];
    legal.clear();
    for (const m of moves) legal.add(m.to);
    for (const sq of [...picking.values()]) {
      const p = game.get(sq),
        pos = at(sq);
      if (p) {
        const id = p.color + p.type,
          n = used.get(id) ?? 0;
        if (!slots.has(id)) slots.set(id, []);
        const a = (slots.get(id)![n] ??= sculpt(p));
        used.set(id, n + 1);
        a.root.position.copy(pos);
        a.root.visible = true;
        a.root.rotation.y = a.white ? pi - 0.39 : 0.39;
        rest(a);
        units.add(a.root);
        actors.set(sq, a);
        a.root.traverse((o) => {
          if (o instanceof T.Mesh) picking.set(o, sq);
        });
        if (!a.root.userData.shadow) {
          part(a.root, tube, shade, 0, 0.008, 0, 0.76, 0.009, 0.58);
          a.root.userData.shadow = true;
        }
      }
      const move = moves.find((m) => m.to === sq);
      const danger =
        p?.type === 'k' && p.color === game.turn() && game.inCheck();
      if (
        move ||
        danger ||
        sq === selected ||
        sq === last?.to ||
        sq === last?.from
      ) {
        const marker = part(
          fx,
          move && !move.captured ? dot : seal,
          danger || move?.captured
            ? warn
            : move || sq === selected
              ? ice
              : amber,
          pos.x,
          0.024,
          pos.z,
          1,
          1,
          1,
        );
        marker.rotation.x = -pi / 2;
        if (sq === selected || danger || move?.captured) {
          const halo = new T.Mesh(
            runeTile,
            sq === selected ? selectedRune : dangerRune,
          );
          halo.position.copy(pos).y = 0.027;
          halo.rotation.x = -pi / 2;
          fx.add(halo);
        }
      }
    }
    view();
    draw();
  }
  let scheduled = 0,
    startX = 0,
    startY = 0,
    startAngle = 0,
    startPitch = 0,
    drag = false;
  function redrawCamera() {
    if (scheduled) return;
    scheduled = requestAnimationFrame(() => {
      scheduled = 0;
      if (!moving) {
        view();
        draw(true);
      }
    });
  }
  const touches = new Map<number, T.Vector2>();
  let initialSpan = 0,
    initialScale = 1;
  function span() {
    const [a, b] = Array.from(touches.values());
    return Math.max(1, a.distanceTo(b));
  }
  canvas.onpointerdown = (e) => {
    if (e.button !== 0 || moving) return;
    if (!model && e.pointerType === 'touch') {
      if (touches.size >= 2) return;
      touches.set(e.pointerId, new T.Vector2(e.clientX, e.clientY));
      canvas.setPointerCapture(e.pointerId);
      if (touches.size === 2) {
        drag = true;
        initialSpan = span();
        initialScale = scale;
        return;
      }
    }
    if (!e.isPrimary) return;
    startX = e.clientX;
    startY = e.clientY;
    startAngle = model ? spin : angle;
    startPitch = elevation;
    drag = false;
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!canvas.hasPointerCapture(e.pointerId) || moving) return;
    touches.get(e.pointerId)?.set(e.clientX, e.clientY);
    if (touches.size === 2) {
      scale = T.MathUtils.clamp(
        (initialScale * span()) / initialSpan,
        0.65,
        2.25,
      );
      redrawCamera();
      return;
    }
    if (!e.isPrimary || initialSpan) return;
    const dx = e.clientX - startX,
      dy = e.clientY - startY;
    if (Math.hypot(dx, dy) > 5) drag = true;
    if (!drag) return;
    if (model) spin = startAngle + dx * 0.012;
    else {
      adjusted = true;
      angle = startAngle - dx * 0.008;
      elevation = T.MathUtils.clamp(startPitch + dy * 0.006, 0.16, 1.54);
    }
    redrawCamera();
  };
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (model || moving || e.ctrlKey || !e.deltaY) return;
      e.preventDefault();
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? canvas.clientHeight : 1;
      const delta = T.MathUtils.clamp(e.deltaY * unit, -180, 180);
      scale = T.MathUtils.clamp(scale * Math.exp(-delta * 0.0014), 0.65, 2.25);
      redrawCamera();
    },
    { passive: false },
  );
  function release(e: PointerEvent) {
    touches.delete(e.pointerId);
    if (!touches.size) initialSpan = 0;
  }
  canvas.onlostpointercapture = release;
  canvas.onpointercancel = release;
  canvas.onpointerup = (e) => {
    release(e);
    if (
      !e.isPrimary ||
      !canvas.hasPointerCapture(e.pointerId) ||
      drag ||
      moving ||
      model
    )
      return;
    const b = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - b.left)) / b.width - 1,
        1 - (2 * (e.clientY - b.top)) / b.height,
      ),
      camera,
    );
    // A tall piece can project over another occupied tile at shallow angles.
    const hits = ray.intersectObjects([...picking.keys()], false);
    const tile = hits.find((h) => h.object.parent === floor);
    const sq = tile && picking.get(tile.object);
    if (sq && legal.has(sq)) pick(sq);
    else if (hits.length) pick(picking.get(hits[0].object)!);
  };
  const flash = new T.PointLight(0xffb147, 0, 3);
  scene.add(flash);
  async function animate(
    m: Move,
    demo = false,
    hold?: (resume: () => void) => void,
  ) {
    moving = true;
    fx.clear();
    const attacker = actors.get(m.from)!,
      victim = actors.get(m.isEnPassant() ? m.to[0] + m.from[1] : m.to);
    const motion = choreography(attacker),
      { style } = motion;
    const from = at(m.from),
      to = at(m.to),
      target = victim ? victim.root.position.clone() : to;
    const dir = target.clone().sub(from).normalize(),
      facing = Math.atan2(dir.x, dir.z);
    const duelYaw =
      facing -
      pi / 2 +
      (attacker.type === 'q' ? 0.32 : attacker.type === 'r' ? 0.29 : 0.1);
    const reach = style.reach;
    const stop = victim ? target.clone().addScaledVector(dir, -reach) : to;
    const focus = target.clone().addScaledVector(dir, -reach / 2);
    focus.y = 0.59;
    const rook =
      m.isKingsideCastle() || m.isQueensideCastle()
        ? actors.get((m.isKingsideCastle() ? 'h' : 'a') + m.from[1])
        : null;
    const rookMotion = rook ? choreography(rook) : null;
    if (victim) victim.root.rotation.y = facing + pi;
    const height = Math.min(
      victim?.type === 'p' ? 0.64 : 0.84,
      attacker.type === 'p' ? 0.59 : attacker.type === 'r' ? 0.56 : 0.76,
    );
    const shatter = victim
      ? fracture(scene, victim, dir, style.force, height, motion.key)
      : null;
    const contact = target.clone();
    contact.y = height;
    const spell = victim
      ? arcana(scene, attacker, motion.key, contact, dir, style.tip, () =>
          redrawStill?.(),
        )
      : null;
    flash.position.copy(contact).addScaledVector(dir, -0.19);
    flash.color.setHex(spell?.tint ?? 0xffdfac);
    const magic = attacker.type === 'b';
    const bolt = new T.CatmullRomCurve3(
      Array.from(
        { length: 13 },
        (_, i) =>
          new V(
            i === 0 || i === 12 ? 0 : 0.061 * Math.sin(i * 9),
            i / 12 - 0.5,
            i === 0 || i === 12 ? 0 : 0.05 * Math.cos(i * 11),
          ),
      ),
    );
    const beam = new T.Mesh(
      magic && !attacker.white
        ? new T.TubeGeometry(bolt, 24, 0.016, 5)
        : new T.CylinderGeometry(0.014, 0.032, 1, 8),
      attacker.white ? ice : lava,
    );
    beam.visible = false;
    if (victim && magic) scene.add(beam);
    const length = from.distanceTo(stop);
    const travel =
        (victim ? 0.54 : 0.36) +
        Math.sqrt(length) * style.stride * 0.27 +
        length * (attacker.type === 'r' ? 0.205 : 0.135),
      impact = travel + style.charge + style.swingTime,
      duration = victim ? impact + 1.27 : travel;
    const heavy = attacker.type === 'r';
    const vertical = ['wr', 'wk', 'bb', 'wn', 'bp'].includes(motion.key);
    const pause =
      (heavy ? 0.079 : attacker.type === 'p' ? 0.043 : 0.062) * style.force;
    const rawTime = (elapsed: number) => elapsed / 1000 / (demo ? 1.28 : 1);
    // Hold contact, then release the first shards in slow motion.
    function clock(raw: number) {
      const since = raw - impact;
      return (
        raw -
        Math.min(pause, Math.max(0, since)) -
        0.52 * Math.min(0.32, Math.max(0, since - pause))
      );
    }
    // Open the shared duel view on the first burst of debris.
    let sounded = !!hold,
      swung = !!hold;
    let previous = 0,
      elapsed = hold ? (impact + pause + 0.32 + 0.017) * 1280 : 0;
    await new Promise<void>((done) => {
      function frame(now: number) {
        if (previous) {
          const dt = Math.min(now - previous, victim ? 100 : 180);
          const next = elapsed + dt;
          // Even a slow renderer gets a contact frame before the break.
          elapsed =
            rawTime(elapsed) < impact - 1e-7 && rawTime(next) > impact
              ? impact * 1000 * (demo ? 1.28 : 1)
              : next;
        }
        previous = now;
        const time = clock(rawTime(elapsed)),
          p = ease(time / travel),
          after = time - impact;
        const advance = ease((after - 0.41) / 0.69);
        const a = attacker.root;
        a.rotation.y = facing;
        a.position.lerpVectors(from, stop, p).lerp(to, advance);
        if (time < travel) motion.walk(p, length);
        else if (victim) {
          if (after > 0.48) motion.walk(advance, stop.distanceTo(to));
          else motion.attack(after);
        } else motion.reset();
        if (rook) {
          rook.root.rotation.y = m.isKingsideCastle() ? -pi / 2 : pi / 2;
          rook.root.position.x = T.MathUtils.lerp(
            m.isKingsideCastle() ? 3.5 : -3.5,
            m.isKingsideCastle() ? 1.5 : -0.5,
            p,
          );
          rookMotion!.walk(p, m.isKingsideCastle() ? 2 : 3);
        }
        if (victim) {
          victim.root.visible = after <= 0.006;
          shatter!.update(after - 0.006);
          spell!.update(after);
          if (!swung && after >= -style.swingTime) {
            swung = true;
            if (after < -0.025)
              impactSound(style.force, victim.white, motion.key, true);
          }
          if (!sounded && after >= -1e-6) {
            sounded = true;
            impactSound(style.force, victim.white, motion.key);
          }
          const hit = Math.max(0, rawTime(elapsed) - impact);
          if (after >= -1e-6)
            flash.intensity =
              style.force * (spell!.reduced ? 2 : 9) * Math.exp(-hit * 10);
          if (magic && after > -0.27 && after < 0.2) {
            a.updateMatrixWorld(true);
            const tip = attacker.grip.localToWorld(new V(0, style.tip, 0));
            const end = contact.clone();
            if (!attacker.white) tip.copy(contact).add(new V(0.05, 1.55, 0.02));
            end.lerp(tip, 1 - ease((after + 0.115) / 0.115));
            beam.visible = after > -0.115;
            beam.position.lerpVectors(tip, end, 0.5);
            beam.scale.set(1, Math.max(0.001, tip.distanceTo(end)), 1);
            beam.quaternion.setFromUnitVectors(
              new V(0, 1, 0),
              end.sub(tip).normalize(),
            );
            if (after < 0) {
              flash.position.copy(tip);
              flash.intensity = 3 * ease((after + 0.27) / 0.22);
            } else flash.position.copy(contact);
          } else beam.visible = false;
          const z =
            ease(time / (travel * 0.94)) * (1 - ease((after - 0.61) / 0.66));
          const aim = center.clone().lerp(focus, z);
          if (hit > 0 && !spell!.reduced) {
            const shake =
              style.force *
              (heavy ? 0.075 : 0.05) *
              Math.exp(-hit * (heavy ? 7 : 10));
            const kick =
              Math.sin(Math.min(1, hit / 0.24) * pi) * style.force * 0.058;
            aim.addScaledVector(dir, vertical ? 0 : kick);
            if (vertical) aim.y -= kick;
            aim.y += Math.sin(hit * 69) * shake * (vertical ? 1 : 0.43);
            aim.addScaledVector(
              dir,
              Math.sin(hit * 54) * shake * (vertical ? 0.4 : 1),
            );
          }
          // Hide bystanders between the duel and its close-up camera.
          for (const other of actors.values())
            if (other !== attacker && other !== victim)
              other.root.visible = z < 0.62;
          view(aim, z, duelYaw);
        }
        draw();
        if (hold) {
          redrawStill = () => {
            view(focus, 1, duelYaw);
            draw();
          };
          hold(() => {
            hold = undefined;
            redrawStill = undefined;
            previous = 0;
            requestAnimationFrame(frame);
          });
        } else if (time < duration) requestAnimationFrame(frame);
        else done();
      }
      requestAnimationFrame(frame);
    });
    flash.intensity = 0;
    shatter?.dispose();
    spell?.dispose();
    scene.remove(beam);
    beam.geometry.dispose();
    motion.reset();
    rookMotion?.reset();
    moving = false;
  }
  return {
    theme(id: string) {
      surroundings.theme(id);
      const palette =
        id === 'mist'
          ? [0xe7e2c0, 0x497767, 0x315047, 0xfff8df, 0xc0fff2]
          : id === 'forge'
            ? [0xd4a78a, 0x503039, 0x361214, 0xffd0b0, 0xff5418]
            : [0xd4d4de, 0x344474, 0x121838, 0xffefdc, 0x90adff];
      tiles[0].color.setHex(palette[0]);
      tiles[1].color.setHex(palette[1]);
      slate.color.setHex(palette[2]);
      key.color.setHex(palette[3]);
      rim.color.setHex(palette[4]);
      if (redrawStill) redrawStill();
      else if (!moving && actors.size) {
        view();
        draw();
      }
    },
    orient(rad?: number) {
      spin = rad ?? conceptAngle;
      view();
      draw();
    },
    magnify() {
      zoomFactor = zoomFactor === 1 ? 1.86 : 1;
      view();
      draw();
      return zoomFactor !== 1;
    },
    // Allocate the exact rig instances used by sync, spread across frames.
    prepare(piece: Piece) {
      const key = piece.color + piece.type;
      if (!slots.has(key)) slots.set(key, []);
      slots.get(key)!.push(sculpt(piece));
    },
    sync,
    animate,
    inspect(piece: Piece | null) {
      display.clear();
      spin = 0.24;
      zoomFactor = 1;
      model = piece ? sculpt(piece) : null;
      if (model && piece) {
        const a = model;
        a.root.scale.setScalar(
          piece.type === 'b' ? 0.92 : piece.type === 'p' ? 1.07 : 1,
        );
        display.add(a.root);
        part(display, tube, gold, 0, -0.025, 0, 1.22, 0.039, 1.22);
        part(display, tube, slate, 0, -0.099, 0, 1.26, 0.124, 1.26);
        part(display, tube, voidMat, 0, -0.17, 0, 1.32, 0.046, 1.32);
        const { type: t } = piece;
        a.root.scale.x *= 0.925;
        if (t === 'n') spin = piece.color === 'w' ? 0.61 : -0.65;
        else if (piece.color === 'w')
          spin = t === 'q' ? 0.56 : t === 'b' ? 0.32 : 0.37;
        else spin = t === 'r' ? 0.32 : 0.16;
        conceptAngle = spin;
        rest(a);
      }
      view();
      draw();
    },
    toggle() {
      high = !high;
      adjusted = false;
      angle = high ? 0 : defaultAngle();
      elevation = high ? 1.53 : defaultPitch();
      scale = 1;
      view();
      draw();
      return high;
    },
  };
}
