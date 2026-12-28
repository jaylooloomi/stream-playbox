import { fit, footprint, type Decal } from './collage';
import { layout, stickerDeck } from './design';

/**
 * A case decorated the way a person does it: big stickers first, then whatever
 * fits the gaps, overlapping and a little crooked. A few go on wrong, get
 * peeled off and are stuck down again.
 */
export type Move = {
  d: Decal;
  /** The crooked first try. Present when this move peels it off again. */
  from?: Decal;
  start: number;
  length: number;
};
/** A pocket of air trapped under a sticker, relative to its centre and radius. */
export type Pocket = { x: number; y: number; r: number };

const step = 30;
/** Points a sticker can cover. Whole outlines stay inside the rim, so skip it. */
export const caseGrid = Array.from({ length: 17 * 37 }, (_, i) => ({
  x: 60 + (i % 17) * step,
  y: 60 + Math.floor(i / 17) * step,
})).filter(({ x, y }) => x > 330 || y > 344);
const gapTo = (p: { x: number; y: number }, all: Decal[]) =>
  Math.min(...all.map((d) => Math.hypot(d.x - p.x, d.y - p.y) - d.r * 0.92));

export const maxStickers = 26;
export function handmadeCase(style: number, pack: number, random: (n: number) => number) {
  const kinds = stickerDeck(pack, maxStickers, random);
  const crooked = () => {
    const a = random(0.9) - 0.45;
    return random(1) < 0.2 ? a * 1.7 : a;
  };
  // The widest outlines would otherwise not fit between the two sides.
  const place = (d: Decal) =>
    fit({ ...d, r: d.r * Math.min(1, 250 / footprint(d)) });
  const layers = layout(style).map(({ x, y, r }, i) =>
    place({
      x: x + random(44) - 22,
      y: y + random(48) - 24,
      r: r * (0.96 + random(0.16)),
      k: kinds[i],
      a: crooked(),
    }),
  );
  while (layers.length < maxStickers) {
    const bare = caseGrid.filter((p) => gapTo(p, layers) > 0);
    if (bare.length < caseGrid.length * 0.06) break;
    // Look for a big gap, not the biggest: a person eyeballs it.
    let spot = bare[0], room = -1;
    for (let i = 0; i < 14; i++) {
      const p = bare[Math.floor(random(bare.length))], gap = gapTo(p, layers);
      if (gap > room) [spot, room] = [p, gap];
    }
    layers.push(
      place({
        x: spot.x + random(20) - 10,
        y: spot.y + random(20) - 10,
        r: Math.min(104, Math.max(50, room + 22 + random(26))),
        k: kinds[layers.length],
        a: crooked(),
      }),
    );
  }

  // Two or three slips, spread over the work and never on the first sticker.
  const slips = new Map<number, Decal>();
  const count = 2 + Math.floor(random(2));
  for (let i = 0; i < count; i++) {
    const index = 2 + Math.floor(((i + random(0.8)) * (layers.length - 3)) / count);
    const d = layers[index], side = random(1) < 0.5 ? -1 : 1;
    const turned = random(1) < 0.5 ? -1 : 1;
    slips.set(index, fit({
      ...d,
      x: d.x + side * (34 + random(34)),
      y: d.y + random(80) - 40,
      a: d.a + turned * (0.45 + random(0.4)),
    }));
  }
  const moves: Move[] = [];
  let start = 0;
  const add = (move: Omit<Move, 'start'>) => {
    moves.push({ ...move, start });
    start += move.length;
  };
  layers.forEach((d, i) => {
    const wrong = slips.get(i);
    add({ d: wrong ?? d, length: 0.46 + random(0.26) });
    if (wrong) add({ d, from: wrong, length: 1.5 + random(0.3) });
  });

  const pockets = new Map<Decal, Pocket>();
  for (const d of layers) {
    if (random(1) > 0.22) continue;
    const angle = random(Math.PI * 2);
    pockets.set(d, {
      x: 0.4 * Math.cos(angle),
      y: 0.4 * Math.sin(angle),
      r: 0.09 + random(0.07),
    });
  }
  return { layers, moves, pockets };
}

/** The original, steady demonstration, still used by older links. */
export function steadyMoves(layers: Decal[], interval: number): Move[] {
  const length = Math.min(interval, 16 / Math.max(1, layers.length));
  return layers.map((d, i) => ({ d, start: i * length, length }));
}

/** When a crooked sticker leaves the case, as a share of its move. */
export const peelAt = 0.3;
const smooth = (f: number) => {
  const t = Math.min(1, Math.max(0, f));
  return t * t * (3 - 2 * t);
};
export type Pose = Decal & {
  /** 1 is far off to the side, 0 is on the case. */
  lift: number;
  size: number;
  /** False while the tweezers reach for a sticker that is still stuck down. */
  held: boolean;
};
export function pose({ d, from }: Move, f: number): Pose {
  if (!from) {
    const press = Math.max(0, (f - 0.8) / 0.2);
    return { ...d, lift: (1 - f) ** 3, size: 1 - 0.07 * Math.sin(press * Math.PI), held: true };
  }
  if (f < peelAt) return { ...from, lift: (1 - f / peelAt) ** 3, size: 1, held: false };
  // It clings at first, then comes free, hovers while being lined up, and lands.
  const free = smooth((f - peelAt) / 0.18);
  const go = smooth((f - 0.46) / 0.3);
  const down = smooth((f - 0.84) / 0.16);
  const doubt = Math.sin((f - 0.46) * 34) * go * (1 - down);
  const height = free * (1 - down);
  return {
    ...d,
    x: from.x + (d.x - from.x) * go + 16 * height + 5 * doubt,
    y: from.y + (d.y - from.y) * go - 26 * height,
    a: from.a + (d.a - from.a) * go + 0.14 * height + 0.07 * doubt,
    lift: 0,
    size: 1 + 0.16 * height,
    held: true,
  };
}
