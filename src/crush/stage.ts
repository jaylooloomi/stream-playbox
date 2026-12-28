import * as T from 'three';

function paint(
  w: number,
  h: number,
  draw: (c: CanvasRenderingContext2D) => void,
) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  draw(canvas.getContext('2d')!);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
// A drawn workshop: everything static is baked into two textures, so the
// room costs three draw calls regardless of how much detail is in it.
export function workshop() {
  const group = new T.Group();
  const concrete = (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#8b8a88';
    c.fillRect(0, 0, 1024, 1024);
    for (let i = 0; i < 9000; i++) {
      const v = 100 + Math.random() * 70;
      c.fillStyle = `rgba(${v + 4},${v + 2},${v},.3)`;
      const r = Math.random() * 3.4;
      c.fillRect(Math.random() * 1024, Math.random() * 1024, r, r);
    }
    for (let i = 0; i < 26; i++) {
      const x = Math.random() * 1024,
        y = Math.random() * 1024,
        r = 30 + Math.random() * 110;
      const g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, 'rgba(18,20,24,.34)');
      g.addColorStop(1, 'rgba(18,20,24,0)');
      c.fillStyle = g;
      c.fillRect(x - r, y - r, r * 2, r * 2);
    }
    c.strokeStyle = 'rgba(15,17,20,.75)';
    c.lineWidth = 3;
    for (const k of [0, 512]) c.strokeRect(k, -9, 512, 1042);
    c.strokeRect(-9, 512, 1042, 512);
    // Baked exposure, so the shader is a single texture fetch.
    c.fillStyle = 'rgba(13,17,22,.72)';
    c.fillRect(0, 0, 1024, 1024);
  };
  const floorMap = paint(1024, 1024, concrete);
  floorMap.wrapS = floorMap.wrapT = T.RepeatWrapping;
  floorMap.repeat.set(0.1, 0.1);
  // Cut the machine cell out of the slab. Nothing on the floor overlaps.
  const slab = new T.Shape().absarc(0, 0, 24.5, 0, Math.PI * 2);
  slab.holes.push(
    new T.Path([
      new T.Vector2(-4.7, -4.2),
      new T.Vector2(-4.7, 4.2),
      new T.Vector2(4.7, 4.2),
      new T.Vector2(4.7, -4.2),
    ]),
  );
  const floor = new T.Mesh(
    new T.ShapeGeometry(slab).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: floorMap, toneMapped: false }),
  );
  group.add(floor);

  // Painted safety cell around the machine, with a contact shade below it.
  const mark = paint(1024, 1024, (c) => {
    concrete(c);
    c.scale(2, 2);
    const g = c.createRadialGradient(256, 256, 60, 256, 256, 226);
    g.addColorStop(0, 'rgba(4,6,9,.86)');
    g.addColorStop(1, 'rgba(4,6,9,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 512, 512);
    c.lineWidth = 15;
    c.strokeStyle = '#d9a514';
    c.setLineDash([42, 24]);
    c.strokeRect(34, 34, 444, 444);
  });
  const cell = new T.Mesh(
    new T.PlaneGeometry(9.4, 8.4).rotateX(-Math.PI / 2),
    new T.MeshBasicMaterial({ map: mark, toneMapped: false }),
  );
  group.add(cell);

  const wallMap = paint(2048, 1024, (c) => {
    c.fillStyle = '#1b232b';
    c.fillRect(0, 0, 2048, 1024);
    for (let x = 0; x < 2048; x += 32) {
      const g = c.createLinearGradient(x, 0, x + 32, 0);
      g.addColorStop(0, '#141b22');
      g.addColorStop(0.5, '#25303a');
      g.addColorStop(1, '#141b22');
      c.fillStyle = g;
      c.fillRect(x, 0, 32, 1024);
    }
    c.fillStyle = '#10161c';
    for (const x of [150, 640, 1360, 1850]) c.fillRect(x, 0, 48, 1024);
    c.fillRect(0, 250, 2048, 34);
    for (const [x, tint] of [
      [430, '255,177,84'],
      [1024, '132,196,235'],
      [1630, '255,177,84'],
    ] as [number, string][]) {
      const g = c.createRadialGradient(x, 330, 8, x, 480, 560);
      g.addColorStop(0, `rgba(${tint},.62)`);
      g.addColorStop(0.3, `rgba(${tint},.2)`);
      g.addColorStop(1, `rgba(${tint},0)`);
      c.fillStyle = g;
      c.fillRect(0, 0, 2048, 1024);
      c.fillStyle = `rgb(${tint})`;
      c.fillRect(x - 85, 316, 170, 13);
    }
    // Shelves, bins and warning panels are silhouettes, never focal points.
    for (const x of [230, 1440]) {
      c.fillStyle = '#0d1217';
      for (const y of [600, 730, 860]) {
        c.fillRect(x, y, 360, 12);
        for (let k = 0; k < 7; k++) {
          const h = 34 + ((k * 37 + y) % 58);
          c.fillStyle = ['#2b3138', '#3a3022', '#22303a'][k % 3];
          c.fillRect(x + 12 + k * 49, y - h, 38, h);
        }
        c.fillStyle = '#0d1217';
      }
      c.fillRect(x, 560, 10, 464);
      c.fillRect(x + 350, 560, 10, 464);
    }
    const f = c.createLinearGradient(0, 760, 0, 1024);
    f.addColorStop(0, 'rgba(18,24,30,0)');
    f.addColorStop(1, 'rgba(18,24,30,.9)');
    c.fillStyle = f;
    c.fillRect(0, 760, 2048, 264);
  });
  const wall = new T.Mesh(
    new T.CylinderGeometry(24, 24, 24, 48, 1, true),
    new T.MeshBasicMaterial({
      map: wallMap,
      // Lifted so dark items keep a readable silhouette.
      color: new T.Color().setScalar(1.6),
      side: T.BackSide,
      toneMapped: false,
    }),
  );
  wallMap.wrapS = T.RepeatWrapping;
  wallMap.repeat.set(3, 1);
  wall.position.y = 11.5;
  wall.rotation.y = 0.62;
  group.add(wall);
  return group;
}
export function nameplate() {
  return paint(1024, 128, (c) => {
    c.fillStyle = '#12161b';
    c.fillRect(0, 0, 1024, 128);
    c.strokeStyle = '#ffcb18';
    c.lineWidth = 6;
    c.strokeRect(9, 9, 1006, 110);
    c.fillStyle = '#ffcb18';
    c.font = 'italic 900 74px Arial';
    c.textBaseline = 'middle';
    c.fillText('CRUSH LAB', 40, 68);
    c.fillStyle = '#e8edf0';
    c.font = '900 54px Arial';
    c.textAlign = 'right';
    c.fillText('100 T', 980, 68);
  });
}
// Turned steel: concentric tool marks, bruises from earlier crushes and a
// darker rim, so debris reads against something that has been used.
export function turned() {
  return paint(1024, 1024, (c) => {
    c.fillStyle = '#c6ccd0';
    c.fillRect(0, 0, 1024, 1024);
    for (let r = 4; r < 512; r += 1.6) {
      c.strokeStyle = `rgba(${Math.random() < 0.5 ? '30,36,42' : '255,255,255'},${Math.random() * 0.17})`;
      c.lineWidth = 0.6 + Math.random() * 1.5;
      c.beginPath();
      const from = Math.random() * 7;
      c.arc(512, 512, r, from, from + 2 + Math.random() * 4.2);
      c.stroke();
    }
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 7,
        r = Math.random() * 440,
        x = 512 + r * Math.cos(a),
        y = 512 + r * Math.sin(a),
        turn = Math.random() * 7,
        len = 12 + Math.random() * 70;
      c.strokeStyle = `rgba(38,44,50,${0.12 + Math.random() * 0.3})`;
      c.lineWidth = 1 + Math.random() * 2;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + len * Math.cos(turn), y + len * Math.sin(turn));
      c.stroke();
    }
    const g = c.createRadialGradient(512, 512, 60, 512, 512, 512);
    g.addColorStop(0, 'rgba(24,28,33,.42)');
    g.addColorStop(0.5, 'rgba(24,28,33,.05)');
    g.addColorStop(0.9, 'rgba(24,28,33,.12)');
    g.addColorStop(1, 'rgba(24,28,33,.62)');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 1024);
  });
}

// Studio rig for reflections: a large warm softbox at the upper left, a cool
// strip on the right and a dim ceiling. Glossy items pick up real shapes.
export function softboxes() {
  const rig = new T.Scene();
  const add = (
    color: number,
    power: number,
    w: number,
    h: number,
    x: number,
    y: number,
    z: number,
  ) => {
    const o = new T.Mesh(
      new T.PlaneGeometry(w, h),
      new T.MeshBasicMaterial({
        color: new T.Color(color).multiplyScalar(power),
        side: T.DoubleSide,
        toneMapped: false,
      }),
    );
    o.position.set(x, y, z);
    o.lookAt(0, 0, 0);
    rig.add(o);
  };
  rig.background = new T.Color(0x39424c);
  add(0xfff0d6, 9, 5, 3.4, -5, 5, 4.5);
  add(0xbfe0ff, 8, 1.3, 7, 7, 2, 1.5);
  add(0x9fd0ff, 7, 6, 1.6, 2, 3.5, -7);
  add(0xffffff, 2.4, 7, 7, 0, 8, 0);
  add(0x171b20, 1, 20, 20, 0, -4, 0);
  return rig;
}
export function shade() {
  return paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 14, 64, 64, 64);
    g.addColorStop(0, 'rgba(5,8,12,.86)');
    g.addColorStop(0.5, 'rgba(5,8,12,.55)');
    g.addColorStop(1, 'rgba(5,8,12,0)');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
}
