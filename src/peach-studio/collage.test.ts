import { describe, expect, it } from 'vitest';
import {
  Collage,
  fit,
  spaceStickers,
  footprint,
  spriteRadius,
} from './collage';
import { layout, stickerDeck } from './design';
import { lookRandom } from './look';

const rabbit = { x: 300, y: 680, r: 76, k: 1, a: 0 };
const heart = { ...rabbit, x: 390, k: 3 };

describe('editable case stickers', () => {
  it('moves to an exact depth in one edit and preserves every other layer', () => {
    const c = new Collage();
    const layers = [rabbit, heart, { ...rabbit, k: 5 }, { ...heart, k: 6 }];
    c.layers = layers;
    c.pickLayer(1);
    const alternate = c.fork();
    c.moveLayer(0, 2);
    expect(c.layers.map((d) => d.k)).toEqual([3, 5, 1, 6]);
    expect(c.current).toBe(rabbit);
    expect(alternate.layers).toEqual(layers);
    c.undo();
    expect(c.layers).toEqual(layers);
    expect(c.current).toBe(heart);
    expect(c.canUndo).toBe(false);
    c.moveLayer(2, 2);
    c.moveLayer(1, -1);
    expect(c.canRedo).toBe(true);
    c.redo();
    c.moveLayer(2, 0);
    expect(c.layers).toEqual(layers);
  });
  it('keeps a picked layer draggable after rotating or resizing it', () => {
    const c = new Collage();
    c.layers = [rabbit, { ...rabbit, k: 3 }];
    c.pickLayer(0);
    c.edit('rotate');
    c.edit('smaller');
    c.begin(rabbit, rabbit);
    expect(c.selected).toBe(0);
    c.end();
    c.begin(rabbit, rabbit);
    expect(c.selected).toBe(1);
  });
  it('restores a pending layer pick independently in each draft', () => {
    const original = new Collage();
    const top = { ...rabbit, k: 3 };
    original.layers = [rabbit, top];
    original.pickLayer(0);
    const draft = original.fork();
    for (const branch of [draft, original]) {
      branch.begin(rabbit, rabbit);
      expect(branch.current).toBe(rabbit);
      branch.move({ x: 400, y: 680 });
      branch.end();
      expect(branch.layers[0].x).toBe(400);
      expect(branch.layers[1]).toBe(top);
      branch.begin(rabbit, rabbit);
      expect(branch.current).toBe(top);
      branch.end();
    }
    draft.undo();
    expect(draft.layers[0]).toBe(rabbit);
    expect(original.layers[0].x).toBe(400);
  });
  it('keeps the covered layer picked across interrupted gestures', () => {
    const c = new Collage();
    const top = { ...rabbit, k: 3 };
    c.layers = [rabbit, top];
    c.pickLayer(0);
    for (const forceNew of [false, true]) {
      c.begin(rabbit, rabbit, forceNew);
      c.move({ x: 400, y: 680 });
      c.end(true);
      expect(c.current).toBe(rabbit);
      expect(c.canUndo).toBe(false);
    }
    c.begin(rabbit, rabbit);
    expect(c.selected).toBe(0);
    c.move({ x: 400, y: 680 });
    c.end();
    expect(c.layers[1]).toBe(top);
    c.undo();
    expect(c.layers).toEqual([rabbit, top]);
  });
  it('moves a covered sticker once without changing the stacking order', () => {
    const c = new Collage();
    const top = { ...rabbit, k: 3 };
    c.layers = [rabbit, top];
    c.pickLayer(0);
    expect(c.canUndo).toBe(false);
    c.begin(rabbit, rabbit);
    c.move({ x: 400, y: 680 });
    c.end();
    expect(c.layers[0].x).toBe(400);
    expect(c.layers[1]).toBe(top);
    c.undo();
    expect(c.layers).toEqual([rabbit, top]);
    c.begin(rabbit, rabbit);
    expect(c.selected).toBe(1);
    c.end();
    expect(c.canRedo).toBe(true);
  });
  it('keeps independent undo and redo stacks for comparison alternatives', () => {
    const b = new Collage();
    b.begin(rabbit, rabbit);
    b.end();
    b.recolor(2);
    b.undo();
    const a = b.fork();
    b.recolor(3);
    expect(b.canRedo).toBe(false);
    a.redo();
    expect(a.theme).toBe(2);
    expect(b.theme).toBe(3);
    a.undo();
    a.undo();
    expect(a.layers).toHaveLength(0);
    expect(b.layers).toHaveLength(1);
    b.undo();
    expect(b.theme).toBe(0);
    expect(b.layers).toHaveLength(1);
  });
  it('grabs a rotated protruding tip through a transparent upper layer', () => {
    const board = new Collage((k, x, y) => k === 10 && x === 456 && y === 256);
    const shell = { ...rabbit, k: 10, r: 80, a: Math.PI / 2 };
    const tip = { x: shell.x, y: shell.y + 100 };
    board.layers = [shell];
    expect(board.hit(tip)).toBe(0);
    board.layers.push({ ...heart, ...tip });
    board.begin(tip, rabbit);
    expect(board.current.k).toBe(10);
    board.move({ ...tip, x: tip.x + 20 });
    board.end();
    expect(board.layers[0].x).toBe(shell.x + 20);
    board.undo();
    expect(board.layers[0]).toEqual(shell);
    expect(board.hit({ ...tip, x: tip.x + 30 })).toBe(1);
    expect(board.hit({ x: 5, y: 5 })).toBe(-1);
  });
  it('keeps all 32 rotated silhouettes inside the texture, case and camera margins', () => {
    for (let k = 0; k < 32; k++) {
      const d = { ...rabbit, k, r: 190 };
      expect(footprint({ ...d, r: spriteRadius })).toBeLessThan(256);
      for (const [x, y] of [
        [-100, -100],
        [700, 1300],
        [350, 200],
      ]) {
        const placed = fit({ ...d, x, y });
        const gap = footprint(d) + 6;
        expect(
          Math.min(
            placed.x,
            600 - placed.x,
            placed.y,
            1200 - placed.y,
            Math.max(placed.x - 284, placed.y - 298),
          ),
        ).toBeGreaterThanOrEqual(gap - 1e-6);
      }
    }
  });
  it('keeps randomized outlines apart in four layouts and three packs', () => {
    let minEdge = Infinity,
      minGap = Infinity,
      minSize = Infinity;
    for (let seed = 0; seed < 500; seed++) {
      for (let style = 0; style < 4; style++)
        for (let pack = 0; pack < 4; pack++) {
          const random = lookRandom(seed);
          const slots = layout(style);
          const deck = stickerDeck(pack, slots.length, random);
          const pieces = spaceStickers(
            slots.map(({ x, y, r }, i) => ({
              x: x + random(18) - 9,
              y: y + random(22) - 11,
              r: r * (0.94 + random(0.11)),
              k: deck[i],
              a: random(0.76) - 0.38,
            })),
          );
          for (const [i, p] of pieces.entries()) {
            minSize = Math.min(minSize, p.r);
            minEdge = Math.min(
              minEdge,
              Math.min(
                p.x,
                600 - p.x,
                p.y,
                1200 - p.y,
                Math.max(p.x - 284, p.y - 298),
              ) - footprint(p),
            );
            for (const q of pieces.slice(0, i))
              minGap = Math.min(
                minGap,
                Math.hypot(q.x - p.x, q.y - p.y) - footprint(p) - footprint(q),
              );
          }
        }
    }
    expect(minSize).toBeGreaterThan(40);
    expect(minGap).toBeGreaterThanOrEqual(8 - 1e-6);
    expect(minEdge).toBeGreaterThanOrEqual(6 - 1e-6);
  });
  it('moves a sticker from autoplay as one reversible gesture', () => {
    const c = new Collage();
    c.layers.push(rabbit);
    c.begin({ x: 317, y: 680 }, heart);
    for (let y = 681; y <= 950; y++) c.move({ x: 317, y });
    c.end();
    expect(c.layers).toEqual([{ ...rabbit, y: 950 }]);
    c.undo();
    expect(c.layers).toEqual([rabbit]);
    expect(c.canUndo).toBe(false);
    c.redo();
    expect(c.current.y).toBe(950);
  });
  it('selects the front sticker and can bring another sticker above it', () => {
    const c = new Collage();
    c.begin(rabbit, rabbit);
    c.end();
    c.begin(heart, heart, true);
    c.end();
    const overlap = { x: 350, y: 680 };
    expect(c.layers[c.hit(overlap)]).toEqual(heart);
    c.begin(rabbit, heart);
    c.end();
    c.edit('raise');
    expect(c.layers[c.hit(overlap)]).toEqual(rabbit);
    c.undo();
    expect(c.layers[c.hit(overlap)]).toEqual(heart);
  });
  it('preserves composition across theme changes and their undo history', () => {
    const c = new Collage();
    c.layers.push(rabbit, heart);
    c.recolor(3);
    c.undo();
    expect(c.theme).toBe(0);
    c.redo();
    expect(c.theme).toBe(3);
    expect(c.layers).toEqual([rabbit, heart]);
  });
  it('cancels drags, restores deleted stickers and drops redo on a new edit', () => {
    const c = new Collage();
    c.begin(rabbit, rabbit);
    c.end(true);
    expect(c.layers).toHaveLength(0);
    c.begin(rabbit, rabbit);
    c.end();
    c.edit('rotate');
    c.edit('larger');
    c.edit('remove');
    c.undo();
    expect(c.current).toMatchObject({ r: 94, a: Math.PI / 8 });
    c.edit('smaller');
    expect(c.canRedo).toBe(false);
    expect(c.current.r).toBe(76);
  });
  it('keeps dragged artwork clear of the edges and camera', () => {
    for (const r of [40, 76, 115, 190]) {
      for (const x of [-500, 100, 300, 800])
        for (const y of [-40, 240, 600, 1900]) {
          const d = fit({ ...rabbit, r, x, y });
          expect(Math.min(d.x, 600 - d.x, d.y, 1200 - d.y)).toBeGreaterThan(r);
          expect(d.x - r > 284 || d.y - r > 298).toBe(true);
        }
    }
  });
});
