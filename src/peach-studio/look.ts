// Version the recipe because changing the order of draws changes the result.
export type Look = {
  mode: number;
  palette: number;
  pack: number;
  style: number;
  seed: number;
};

export function lookHash({ mode, palette, pack, style, seed }: Look) {
  return '#look=1' + mode + palette + pack + style + '-' + seed.toString(36);
}

export function readLook(hash: string): Look | undefined {
  const match = /^#look=1([0-2])([0-4])([0-2])([0-2])-([a-z0-9]{1,7})$/.exec(
    hash,
  );
  if (!match) return;
  const seed = parseInt(match[5], 36);
  if (seed > 0xffffffff) return;
  return {
    mode: +match[1],
    palette: +match[2],
    pack: +match[3],
    style: +match[4],
    seed,
  };
}

export function lookRandom(seed: number) {
  return (range: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed / 4294967296) * range;
  };
}
