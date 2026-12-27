import type { Decal } from './collage';

// Version the recipe because changing the order of draws changes the result.
export type Look = {
  version: 1 | 2 | 3;
  mode: number;
  palette: number;
  pack: number;
  style: number;
  seed: number;
  layers?: Decal[];
};

// Fixed-size, URL-safe records in draw order. Never deserialize assets or code.
export const maxSharedLayers = 80;
const stride = 17;
function encodeLayers(layers: Decal[]) {
  const bytes = new Uint8Array(layers.length * stride);
  const view = new DataView(bytes.buffer);
  layers.forEach(({ k, x, y, r, a }, i) => {
    const at = i * stride;
    bytes[at] = k;
    view.setFloat32(at + 1, x);
    view.setFloat32(at + 5, y);
    view.setFloat32(at + 9, r);
    view.setFloat32(at + 13, a % (2 * Math.PI));
  });
  return btoa(String.fromCharCode(...bytes))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replace(/=+$/, '');
}
function decodeLayers(value: string) {
  if (!/^[a-zA-Z0-9_-]+$/.test(value)) return;
  let bytes: Uint8Array;
  try {
    bytes = Uint8Array.from(
      atob(value.replaceAll('-', '+').replaceAll('_', '/')),
      (c) => c.charCodeAt(0),
    );
  } catch {
    return;
  }
  if (
    !bytes.length ||
    bytes.length % stride ||
    bytes.length > maxSharedLayers * stride
  )
    return;
  const view = new DataView(bytes.buffer);
  const layers: Decal[] = [];
  for (let at = 0; at < bytes.length; at += stride) {
    const k = bytes[at],
      x = view.getFloat32(at + 1),
      y = view.getFloat32(at + 5),
      r = view.getFloat32(at + 9),
      a = view.getFloat32(at + 13);
    if (!(
      k < 24 &&
      x >= 0 &&
      x <= 600 &&
      y >= 0 &&
      y <= 1200 &&
      r >= 1 &&
      r <= 190 &&
      Math.abs(a) <= 6.284
    ))
      return;
    layers.push({ k, x, y, r, a });
  }
  return layers;
}

export function lookHash({
  version,
  mode,
  palette,
  pack,
  style,
  seed,
  layers,
}: Look) {
  return (
    '#look=' +
    version +
    mode +
    palette +
    pack +
    style +
    '-' +
    seed.toString(36) +
    (layers ? '~' + encodeLayers(layers) : '')
  );
}

export function readLook(hash: string): Look | undefined {
  if (hash.length > 1850) return;
  const [recipe, payload] = hash.split('~', 2);
  if (hash.indexOf('~') !== hash.lastIndexOf('~')) return;
  const match =
    /^#look=([123])([0-2])([0-4])([0-2])([0-2])-([a-z0-9]{1,7})$/.exec(recipe);
  if (!match) return;
  const layers = payload === undefined ? undefined : decodeLayers(payload);
  if (payload !== undefined && (!layers || match[2] !== '0')) return;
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
    ...(layers ? { layers } : {}),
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
