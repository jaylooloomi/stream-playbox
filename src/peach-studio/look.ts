// Version the recipe because changing the order of draws changes the result.
export type Look = {
  version: 1 | 2;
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
    /^#look=([12])([0-2])([0-4])([0-2])([0-2])-([a-z0-9]{1,7})$/.exec(hash);
  if (!match) return;
  const seed = parseInt(match[6], 36);
  if (seed > 0xffffffff) return;
  return {
    version: match[1] === '2' ? 2 : 1,
    mode: +match[2],
    palette: +match[3],
    pack: +match[4],
    style: +match[5],
    seed,
  };
}

export function lookRandom(seed: number) {
  return (range: number) => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return (seed / 4294967296) * range;
  };
}
