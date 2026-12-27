import type { Point } from './design';

export type Decal = Point & { k: number; a: number; r: number };
type Snapshot = { layers: Decal[]; selected: number; theme: number };
// Circumradii of the opaque outlines, as percentages of the drawing radius.
// Include the white die-cut border and two points of rasterization allowance.
const outlines = [
  114, 143, 116, 114, 120, 118, 119, 112, 151, 119, 150, 125, 134, 134, 117,
  113, 123, 110, 117, 109, 108, 133, 127, 124,
  125, 127, 123, 133, 126, 119, 123, 128,
];
export const spriteRadius = 160;
export const selectionRadius = (d: Decal) => d.r * 1.17 + 7;
export function footprint(d: Decal) {
  return (d.r * (outlines[d.k] ?? 152)) / 100;
}

// Move centers only enough to fit the smallest editable designs. Split space in
// proportion to their original sizes, including the large wreath centerpiece.
export function spaceStickers(input: Decal[]) {
  const pieces = input.map((d) => ({ ...fit({ ...d, r: 41 }), r: d.r }));
  const minimum = pieces.map((d) => footprint({ ...d, r: 41 }));
  const radii = pieces.map(footprint);
  return pieces.map((d, i) => {
    const edge = Math.min(
      d.x,
      600 - d.x,
      d.y,
      1200 - d.y,
      Math.max(d.x - 284, d.y - 298),
    );
    let scale = Math.min(1, (edge - 6) / radii[i]);
    for (const [j, other] of pieces.entries()) {
      if (i === j) continue;
      const distance = Math.hypot(other.x - d.x, other.y - d.y);
      const available = distance - 8;
      const share = (available * radii[i]) / (radii[i] + radii[j]);
      const limit = Math.min(
        available - minimum[j],
        Math.max(minimum[i], share),
      );
      scale = Math.min(scale, limit / radii[i]);
    }
    return { ...d, r: d.r * scale };
  });
}
export type Edit = 'smaller' | 'larger' | 'rotate' | 'remove' | 'raise';

// Keep the artwork inside the glass and away from the camera island.
export function fit(d: Decal): Decal {
  const margin = footprint(d) + 6;
  const x = Math.max(margin, Math.min(600 - margin, d.x));
  const y = Math.max(margin, Math.min(1200 - margin, d.y));
  if (x < 284 + margin && y < 298 + margin) {
    if (284 + margin <= 600 - margin && x - 284 > y - 298)
      return { ...d, x: 284 + margin, y };
    return { ...d, x, y: 298 + margin };
  }
  return { ...d, x, y };
}

export class Collage {
  constructor(
    private opaque?: (kind: number, x: number, y: number) => boolean,
  ) {}
  theme = 0;
  recolor(theme: number) {
    if (this.moving || this.theme === theme) return;
    this.commit(this.snapshot());
    this.theme = theme;
  }
  private past: Snapshot[] = [];
  private future: Snapshot[] = [];
  private gesture?: {
    before: Snapshot;
    origin: Point;
    item: Decal;
    added: boolean;
  };
  layers: Decal[] = [];
  selected = -1;

  get current() {
    return this.layers[this.selected];
  }
  get canUndo() {
    return !!this.past.length;
  }
  get canRedo() {
    return !!this.future.length;
  }
  get moving() {
    return !!this.gesture;
  }

  private snapshot(): Snapshot {
    return { layers: this.layers, selected: this.selected, theme: this.theme };
  }
  // Edits replace layer arrays. Give each comparison branch its own stacks.
  fork() {
    const copy = new Collage(this.opaque);
    Object.assign(copy, this.snapshot());
    // Preserve the one-use drag target along with the visible selection.
    // Each branch consumes its own pick independently.
    copy.picked = this.picked;
    copy.past = this.past.slice();
    copy.future = this.future.slice();
    return copy;
  }
  private commit(before: Snapshot) {
    this.past.push(before);
    if (this.past.length > 80) this.past.shift();
    this.future = [];
  }
  undo() {
    if (!this.canUndo || this.moving) return;
    this.picked = undefined;
    this.future.push(this.snapshot());
    Object.assign(this, this.past.pop());
  }
  redo() {
    if (!this.canRedo || this.moving) return;
    this.picked = undefined;
    this.past.push(this.snapshot());
    Object.assign(this, this.future.pop());
  }
  hit(pt: Point) {
    let fallback = -1;
    for (let i = this.layers.length - 1; i >= 0; i--) {
      const d = this.layers[i];
      const dx = pt.x - d.x,
        dy = pt.y - d.y;
      const distance = Math.hypot(dx, dy);
      if (fallback < 0 && distance <= Math.max(d.r, 56)) fallback = i;
      if (!this.opaque || distance > footprint(d)) continue;
      // Invert drawCase's rotation and scale before testing the die-cut border.
      const c = (Math.cos(d.a) * spriteRadius) / d.r;
      const s = (Math.sin(d.a) * spriteRadius) / d.r;
      if (
        this.opaque(
          d.k,
          Math.floor(256 + dx * c + dy * s),
          Math.floor(256 - dx * s + dy * c),
        )
      )
        return i;
    }
    return fallback;
  }
  private picked?: Decal;
  moveLayer(from: number, to: number) {
    if (this.moving || from === to || !this.layers[from] || !this.layers[to])
      return;
    this.commit(this.snapshot());
    const next = this.layers.slice();
    const [item] = next.splice(from, 1);
    next.splice(to, 0, item);
    this.layers = next;
    this.pickLayer(to);
  }
  pickLayer(index: number) {
    if (this.moving || !this.layers[index]) return;
    this.selected = index;
    this.picked = this.current;
  }
  begin(origin: Point, candidate: Decal, forceNew = false, anchor = origin) {
    const before = this.snapshot();
    const picked = this.picked;
    const withinRing = picked && picked === this.current &&
      Math.hypot(origin.x - picked.x, origin.y - picked.y) <= selectionRadius(picked);
    this.selected = forceNew ? -1 : withinRing ? this.selected : this.hit(origin);
    const added = this.selected < 0;
    if (added) {
      this.selected = this.layers.length;
      this.layers = [...this.layers, fit(candidate)];
    }
    this.gesture = {
      before,
      origin: anchor,
      item: added ? candidate : this.current,
      added,
    };
  }
  move(pt: Point) {
    if (!this.gesture) return;
    const { origin, item } = this.gesture;
    const next = fit({
      ...item,
      x: item.x + pt.x - origin.x,
      y: item.y + pt.y - origin.y,
    });
    this.layers = this.layers.map((d, i) => (i === this.selected ? next : d));
  }
  end(cancel = false) {
    if (!this.gesture) return;
    const { before, item, added } = this.gesture;
    this.gesture = undefined;
    if (cancel) {
      Object.assign(this, before);
      return;
    }
    // Only a completed gesture consumes the layer pick. Cancellation
    // restores the same layer objects, so a retry can still grab it.
    this.picked = undefined;
    if (
      added ||
      Math.hypot(item.x - this.current.x, item.y - this.current.y) > 2
    )
      this.commit(before);
    else this.layers = before.layers;
  }
  edit(op: Edit) {
    const item = this.current;
    if (!item || this.moving) return;
    const before = this.snapshot();
    if (op === 'remove' || op === 'raise') {
      if (op === 'raise' && this.selected === this.layers.length - 1) return;
      this.layers = this.layers.filter((_, i) => i !== this.selected);
      this.picked = undefined;
      this.selected = -1;
      if (op === 'raise') {
        this.selected = this.layers.length;
        this.layers.push(item);
      }
    } else {
      const r =
        op === 'rotate'
          ? item.r
          : Math.max(40, Math.min(190, item.r + (op === 'larger' ? 18 : -18)));
      if (op !== 'rotate' && r === item.r) return;
      const next = fit({
        ...item,
        r,
        a: item.a + (op === 'rotate' ? Math.PI / 8 : 0),
      });
      this.layers = this.layers.map((d, i) => (i === this.selected ? next : d));
      if (this.picked === item) this.picked = next;
    }
    this.commit(before);
  }
}
