import type { Decal } from './collage';

// Version the recipe because changing the order of draws changes the result.
export type Look = {
  version: 1 | 2 | 3 | 4 | 5 | 6;
  mode: number;
  palette: number;
  pack: number;
  style: number;
  seed: number;
  paper?: number;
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
      k < 32 &&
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
  paper,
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
    (paper !== undefined ? '.w' + paper : '') +
    (layers ? '~' + layers.length + '.' + encodeLayers(layers) : '')
  );
}

// Compact case records use 9 URL-safe characters (54 bits) per sticker.
// 18 bits for X and motif, 24 for Y and radius, 12 for rotation.
const alphabet =
  'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
function digits(value: number, width: number) {
  let result = '';
  for (let i = 0; i < width; i++) {
    result = alphabet[value & 63] + result;
    value >>>= 6;
  }
  return result;
}
function numberOf(value: string) {
  let n = 0;
  for (const character of value) n = n * 64 + alphabet.indexOf(character);
  return n;
}
const turn = Math.PI * 2;
export function compactCaseHash(look: Look) {
  const { layers, palette, pack, style, seed } = look;
  if (look.mode !== 0 || !layers?.length || layers.length > maxSharedLayers)
    return;
  let hash =
    '#c1' +
    digits(layers.length, 2) +
    palette +
    pack +
    style +
    seed.toString(36) +
    '~';
  for (const { k, x, y, r, a } of layers) {
    hash +=
      digits(Math.round(x * 13) * 32 + k, 3) +
      digits(Math.round(y * 13) * 1024 + Math.round(r * 5), 4) +
      digits(Math.round((a / turn) * 4096) & 4095, 2);
  }
  return hash;
}
function readCompactCase(hash: string): Look | undefined {
  const match =
    /^#c1([\w-]{2})([0-4])([0-3])([0-3])([a-z0-9]{1,7})~([\w-]+)$/.exec(hash);
  if (!match) return;
  const count = numberOf(match[1]),
    seed = parseInt(match[5], 36),
    payload = match[6];
  if (
    seed > 0xffffffff ||
    count > maxSharedLayers ||
    payload.length !== count * 9
  )
    return;
  const layers: Decal[] = [];
  for (let i = 0; i < payload.length; i += 9) {
    const first = numberOf(payload.slice(i, i + 3));
    const second = numberOf(payload.slice(i + 3, i + 7));
    const k = first & 31,
      x = (first >>> 5) / 13,
      y = (second >>> 10) / 13,
      r = (second & 1023) / 5;
    const a = (numberOf(payload.slice(i + 7, i + 9)) * turn) / 4096;
    if (x > 600 || y > 1200 || r < 1 || r > 190) return;
    layers.push({ k, x, y, r, a });
  }
  return {
    version: 2,
    mode: 0,
    palette: +match[2],
    pack: +match[3],
    style: +match[4],
    seed,
    layers,
  };
}

export function readLook(hash: string): Look | undefined {
  if (hash.length > 1850) return;
  if (hash.startsWith('#c1')) return readCompactCase(hash);
  const [recipe, payload] = hash.split('~', 2);
  if (hash.indexOf('~') !== hash.lastIndexOf('~')) return;
  const match =
    /^#look=([1-6])([0-2])([0-4])([0-3])([0-3])-([a-z0-9]{1,7})(?:\.w([0-3]))?$/.exec(recipe);
  if (!match) return;
  if (match[4] === '3' && match[2] !== '0' && !['4', '5'].includes(match[1])) return;
  if (match[5] === '3' && !['20', '42', '60'].includes(match[1] + match[2])) return;
  if (match[7] !== undefined && match[2] !== '1') return;
  // Legacy links have only base64url data. New links declare the layer
  // count so truncation at a complete record cannot silently lose stickers.
  const counted = payload?.match(/^([1-9]\d?)\.(.+)$/);
  const layers = payload === undefined ? undefined : decodeLayers(counted?.[2] ?? payload);
  if (counted && layers?.length !== Number(counted[1])) return;
  if (payload !== undefined && (!layers || match[2] !== '0')) return;
  if (match[1] === '5' && match[2] !== '1') return;
  // Version 6 is the crowded, handmade case.
  if (match[1] === '6' && match[2] !== '0') return;
  if (['3', '4'].includes(match[1]) && match[2] !== '2') return;
  const seed = parseInt(match[6], 36);
  if (seed > 0xffffffff) return;
  return {
    version: Number(match[1]) as Look['version'],
    mode: +match[2],
    palette: +match[3],
    pack: +match[4],
    style: +match[5],
    seed,
    ...(match[7] !== undefined ? { paper: +match[7] } : {}),
    ...(layers ? { layers } : {}),
  };
}

// An independent stream keeps palette, deck and camera draws compatible.
export function nailDesign(look: Look) {
  const modern = look.version >= 3;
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
