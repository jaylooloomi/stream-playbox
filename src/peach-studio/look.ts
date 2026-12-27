// Version the recipe because changing the order of draws changes the result.
export type Look = {
  version: 1 | 2 | 3;
  mode: number;
  palette: number;
  pack: number;
  style: number;
  seed: number;
};

export function lookHash({ version, mode, palette, pack, style, seed }: Look) {
  return (
    '#look=' + version + mode + palette + pack + style + '-' + seed.toString(36)
  );
}

export function readLook(hash: string): Look | undefined {
  const match =
    /^#look=([123])([0-2])([0-4])([0-2])([0-2])-([a-z0-9]{1,7})$/.exec(hash);
  if (!match) return;
  if (match[1] === '3' && match[2] !== '2') return;
  const seed = parseInt(match[6], 36);
  if (seed > 0xffffffff) return;
  return {
    version: match[1] === '3' ? 3 : match[1] === '2' ? 2 : 1,
    mode: +match[2],
    palette: +match[3],
    pack: +match[4],
    style: +match[5],
    seed,
  };
}

// An independent stream keeps palette, deck and camera draws compatible.
export function nailDesign(look: Look) {
  const modern = look.version === 3;
  const random = lookRandom(look.seed ^ 0x86bcda35);
  const reverse = modern && random(1) < 0.5;
  const depth = modern ? 300 + random(140) : 345;
  const charm = modern
    ? { x: 260 + random(80), y: 475 + random(250) }
    : { x: 310, y: 596 };
  const variant = modern ? look.seed % 3 : 0;
  const side = reverse ? -1 : 1;
  const pearls = Array.from({ length: variant === 2 ? 7 : 5 }, (_, i) => {
    if (variant === 2) {
      const angle = (i * Math.PI) / 3;
      const r = i === 6 ? 0 : 70;
      return {
        x: 300 + side * (52 + r * Math.cos(angle)),
        y: depth + 215 + r * Math.sin(angle),
      };
    }
    const step = (i - 2) * side;
    if (variant === 1)
      return { x: 300 + step * 57, y: depth + 230 + (i - 2) * 54 };
    return {
      x: 300 + step * 69,
      y: (modern ? 860 + (depth - 370) / 3 : 885) - step ** 2 * 15,
    };
  });
  return { reverse, depth, charm, pearls };
}

export function lookRandom(seed: number) {
  return (range: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed / 4294967296) * range;
  };
}
