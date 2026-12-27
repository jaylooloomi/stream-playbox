export type Point = { x: number; y: number };
export type StrokePoint = Point & { pressure?: number };

export function brushRadius(liner: boolean, pressure?: number) {
  // A mouse or ordinary touch retains a predictable full-width stroke.
  const load =
    pressure === undefined
      ? 1
      : 0.28 + 0.72 * Math.sqrt(Math.min(1, Math.max(0, pressure)));
  return (liner ? 10 : 56) * load;
}
export type Slot = Point & { r: number };

// Deal every design before repeating, including across the refill boundary.
export function stickerDeck(
  pack: number,
  count: number,
  draw = (n: number) => Math.random() * n,
) {
  const kinds: number[] = [];
  while (kinds.length < count) {
    const bag = Array.from({ length: 8 }, (_, i) => pack * 8 + i);
    while (bag.length && kinds.length < count) {
      let index = Math.floor(draw(bag.length));
      if (bag[index] === kinds.at(-1)) index = (index + 1) % bag.length;
      kinds.push(...bag.splice(index, 1));
    }
  }
  return kinds;
}

export function layout(style: number): Slot[] {
  // A zigzag of three large motifs, with smaller accents in the gaps.
  if (style === 3) return [
    { x: 439, y: 155, r: 113 },
    { x: 358, y: 352, r: 53 },
    { x: 161, y: 475, r: 134 },
    { x: 503, y: 445, r: 58 },
    { x: 390, y: 706, r: 158 },
    { x: 99, y: 736, r: 61 },
    { x: 195, y: 989, r: 146 },
    { x: 476, y: 1055, r: 86 },
  ];
  const slots: Slot[] = [{ x: 460, y: 140, r: 95 }];
  if (style === 1) {
    slots.push({ x: 300, y: 712, r: 178 });
    for (let i = 0; i < 10; i++) {
      const angle = (Math.PI * 2 * i) / 10;
      slots.push({
        x: 300 + 230 * Math.sin(angle),
        y: 712 + 355 * Math.cos(angle),
        r: 51,
      });
    }
  } else {
    const columns = style === 2 ? 2 : 3;
    const rows = columns === 2 ? 3 : 4;
    for (let i = 0; i < rows; i++) {
      for (let j = 0; j < columns; j++) {
        slots.push({
          x: ((j + 0.5) * 600) / columns,
          y: 270 + ((i + 0.5) * 925) / rows,
          r: columns === 2 ? 116 : 78,
        });
      }
    }
  }
  return slots;
}

export function pushFilm(front: number, previous: Point, next: Point) {
  const down = next.y - previous.y;
  if (down <= 0) return front;
  // Clip the segment at the side rails so a sparse pointer stream covers
  // the same distance as a dense one, including on re-entry.
  const left = Math.min(previous.x, next.x);
  const right = Math.max(previous.x, next.x);
  if (right < 0 || left > 600) return front;
  const fraction = left === right ? 1 :
    (Math.min(600, right) - Math.max(0, left)) / (right - left);
  return Math.min(1250, front + down * fraction);
}

// Offset at the right end of the blade. Limit changes to the distance
// travelled so neither end can lift film that has already adhered.
export function bladeTilt(tilt: number, start: number, end: number, x: number) {
  const limit = Math.min(56, end, 1250 - end);
  const desired = Math.max(-limit, Math.min(limit, (x - 300) / 4));
  const travel = end - start;
  return Math.max(tilt - travel, Math.min(tilt + travel, desired));
}

// A shallow diagonal can sweep the pressure target across the blade faster
// than either end can travel. Resolve the reversal within the pointer event.
export function swipeTilt(tilt: number, start: number, end: number, fromX: number, toX: number) {
  const travel = end - start;
  if (!travel || end === 1250) return end === 1250 ? 0 : tilt;
  const rail = (x: number) => Math.min(600, Math.max(0, x));
  const from = rail(fromX), to = rail(toX);
  const delta = (to - from) / 4;
  if (Math.abs(delta) > travel) {
    // Mirror leftward strokes so the target always rises. The blade first
    // moves down toward it, possibly resting against the -56 tilt stop.
    const direction = Math.sign(delta);
    const target = direction * (from - 300) / 4;
    const speed = Math.abs(delta) / travel;
    const turn = Math.max(
      (direction * tilt - target) / (1 + speed),
      (-56 - target) / speed,
    );
    if (turn > 0 && turn < travel) {
      tilt = bladeTilt(tilt, start, start + turn, from + (to - from) * turn / travel);
      start += turn;
    }
  }
  return bladeTilt(tilt, start, end, to);
}

export function bubblePosition(
  b: Point & { r: number },
  front: number,
  tilt: number,
) {
  const edge = front + (tilt * (b.x - 300)) / 300;
  const pressure = Math.max(0, edge + b.r - b.y);
  const direction = b.x < 300 ? -1 : 1;
  const x = b.x + direction * pressure * (0.42 + b.r / 50);
  const y = Math.max(b.y, front + (tilt * (x - 300)) / 300 + b.r);
  const scale = Math.max(
    0,
    Math.min(1, x / b.r, (600 - x) / b.r, (1200 - y) / b.r),
  );
  return { x, y, r: b.r * scale, compression: Math.min(1, pressure / b.r) };
}

// Use the same transverse profile for the mesh, cuticle and hit testing.
export function nailWidth(y: number) {
  const v = (y - 600) / 416;
  if (Math.abs(v) >= 1) return 0;
  return (221 + 15 * v) * Math.sqrt(1 - Math.abs(v) ** (v < 0 ? 4.5 : 3.2));
}

// Fit the 32-unit gold rim inside the tapered nail with a little clearance.
export function pearlPosition(point: Point): Point | undefined {
  if (!onSurface(2, point)) return;
  const y = Math.max(226, Math.min(974, point.y));
  const limit = Math.min(nailWidth(y - 34), nailWidth(y + 34)) - 34;
  return { x: Math.max(300 - limit, Math.min(300 + limit, point.x)), y };
}

// Let the edge of a broad brush catch the nail, even if its centre
// starts just beyond the outline. Hard decorations still need a centre hit.
export function touchesNail(point: Point, radius: number) {
  const x = Math.abs(point.x - 300);
  for (let offset = -radius; offset <= radius; offset += 2) {
    const width = nailWidth(point.y + offset);
    if (width > 0 && x < width + Math.sqrt(radius ** 2 - offset ** 2))
      return true;
  }
  return false;
}

export function onSurface(mode: number, { x, y }: Point) {
  if (mode === 2) return Math.abs(x - 300) < nailWidth(y);
  return (
    x >= 0 &&
    x <= 600 &&
    y >= 0 &&
    y <= 1200 &&
    (mode === 1 || x > 300 || y > 320)
  );
}
