import type { StrokePoint } from './design';
import { lookHash, readLook, type Look } from './look';
import type { Finish } from './manicure';
import { bases } from './polish';

const tools: Finish[] = ['gel', 'liner', 'french', 'pearl', 'ribbon'];
type Mark = {
  finish: Finish;
  color: string;
  points: StrokePoint[];
  gradient?: number;
  coat?: boolean;
  move?: { source: number };
};
// Fixed-size buffer bounds decoding and avoids building a huge URL for long drawings.
export function nailHash(look: Look, time: number | undefined, marks: Mark[]) {
  const raw = encode(time, marks, false);
  const packed = encode(time, marks, true);
  if (packed && (!raw || packed.length < raw.length)) return lookHash(look) + '!n2' + packed;
  if (raw) return lookHash(look) + '!n1' + raw;
}

// Predict in the same quantized coordinates as v1. Small changes of velocity
// fit in one byte, and sharp turns fall back to the original absolute sample.
function encode(time: number | undefined, marks: Mark[], packed: boolean) {
  const bytes = new Uint8Array(1350);
  const view = new DataView(bytes.buffer);
  view.setFloat64(0, time ?? -1);
  let offset = packed ? 10 : 8;
  for (const mark of marks) {
    if (offset + 8 + mark.points.length * (packed ? 1 : 5) > bytes.length) return;
    view.setUint32(offset, parseInt(mark.color.slice(1), 16));
    bytes[offset] = mark.coat ? 6 + (mark.gradient ?? -1) : tools.indexOf(mark.finish);
    view.setInt16(offset + 4, mark.move?.source ?? -32768);
    view.setUint16(offset + 6, mark.points.length);
    offset += 8;
    let px = 0, py = 0, vx = 0, vy = 0, force = -1;
    for (const [i, point] of mark.points.entries()) {
      const x = Math.round((point.x + 128) * 32);
      const y = Math.round((point.y + 128) * 32);
      const pressure = point.pressure === undefined ? 255 : Math.round(point.pressure * 254);
      const dx = x - px - vx, dy = y - py - vy;
      const error = Math.max(Math.abs(dx), Math.abs(dy));
      if (packed && i && error <= 7 && force === pressure) {
        bytes[offset++] = (dx + 7) * 15 + dy + 7;
      } else if (packed && i && error <= 127) {
        bytes[offset++] = force === pressure ? 225 : 226;
        bytes[offset++] = dx + 127;
        bytes[offset++] = dy + 127;
        if (force !== pressure) bytes[offset++] = pressure;
      } else {
        if (packed && i) bytes[offset++] = 227;
        if (offset + 5 > bytes.length) return;
        view.setUint16(offset, x);
        view.setUint16(offset + 2, y);
        bytes[offset + 4] = pressure;
        offset += 5;
      }
      if (offset > bytes.length) return;
      vx = i ? x - px : 0;
      vy = i ? y - py : 0;
      px = x;
      py = y;
      force = pressure;
    }
  }
  // Detect chat truncation even when it lands exactly between two strokes.
  if (packed) view.setUint16(8, offset);
  const data = btoa(String.fromCharCode(...bytes.subarray(0, offset)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return data;
}

export function readNail(hash: string) {
  if (hash.length > 1850) return;
  const match = /^(#look=\w{5}-[a-z0-9]+)!n[12]([\w-]{11,1800})$/.exec(hash);
  const packed = hash.includes('!n2');
  if (!match || match[2].length % 4 === 1) return;
  const look = readLook(match[1]);
  if (!look || look.mode !== 2) return;
  const raw = atob(match[2].replaceAll('-', '+').replaceAll('_', '/'));
  const bytes = Uint8Array.from(raw, ch => ch.charCodeAt(0));
  const view = new DataView(bytes.buffer);
  const time = view.getFloat64(0);
  if (time !== -1 && !(time >= 0 && time <= 10.5)) return;
  const marks: Mark[] = [];
  const moved = new Set<number>();
  if (packed && (bytes.length < 10 || view.getUint16(8) !== bytes.length)) return;
  let offset = packed ? 10 : 8;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) return;
    const type = bytes[offset];
    const color = '#' + (view.getUint32(offset) & 0xffffff).toString(16).padStart(6, '0');
    const source = view.getInt16(offset + 4);
    const count = view.getUint16(offset + 6);
    offset += 8;
    if (type > 5 + bases.length || offset + count * (packed ? 1 : 5) > bytes.length) return;
    const coat = type >= 5;
    if (coat ? count !== 0 : !count || (type >= 2 && count !== 1)) return;
    const mark: Mark = { finish: tools[type] ?? 'gel', color, points: [] };
    if (coat) mark.coat = true;
    if (type > 5) mark.gradient = type - 6;
    if (source !== -32768) {
      if (type !== 3 || moved.has(source)) return;
      if (source < 0 ? time < 0 || look.style !== 1 || source < -7
        : marks[source]?.finish !== 'pearl') return;
      moved.add(source);
      mark.move = { source };
    }
    let px = 0, py = 0, vx = 0, vy = 0, force = 255;
    for (let i = 0; i < count; i++) {
      const tag = packed && i ? bytes[offset++] : 227;
      let qx: number, qy: number;
      if (tag === 227) {
        if (offset + 5 > bytes.length) return;
        qx = view.getUint16(offset);
        qy = view.getUint16(offset + 2);
        force = bytes[offset + 4];
        offset += 5;
      } else if (tag < 225) {
        qx = px + vx + Math.floor(tag / 15) - 7;
        qy = py + vy + tag % 15 - 7;
      } else if (tag === 225 || tag === 226) {
        if (offset + (tag === 225 ? 2 : 3) > bytes.length) return;
        qx = px + vx + bytes[offset++] - 127;
        qy = py + vy + bytes[offset++] - 127;
        if (tag === 226) force = bytes[offset++];
      } else return;
      vx = i ? qx - px : 0;
      vy = i ? qy - py : 0;
      px = qx;
      py = qy;
      const x = qx / 32 - 128, y = qy / 32 - 128;
      if (qx < 0 || qy < 0 || x > 728 || y > 1328) return;
      mark.points.push({ x, y, pressure: force === 255 ? undefined : force / 254 });
    }
    marks.push(mark);
  }
  if (!marks.length && time === -1) return;
  return { look, time: time === -1 ? undefined : time, marks };
}
