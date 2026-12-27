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
  const bytes = new Uint8Array(1350);
  const view = new DataView(bytes.buffer);
  view.setFloat64(0, time ?? -1);
  let offset = 8;
  for (const mark of marks) {
    if (offset + 8 + mark.points.length * 5 > bytes.length) return;
    view.setUint32(offset, parseInt(mark.color.slice(1), 16));
    bytes[offset] = mark.coat ? 6 + (mark.gradient ?? -1) : tools.indexOf(mark.finish);
    view.setInt16(offset + 4, mark.move?.source ?? -32768);
    view.setUint16(offset + 6, mark.points.length);
    offset += 8;
    for (const point of mark.points) {
      view.setUint16(offset, Math.round((point.x + 128) * 32));
      view.setUint16(offset + 2, Math.round((point.y + 128) * 32));
      bytes[offset + 4] = point.pressure === undefined ? 255 : Math.round(point.pressure * 254);
      offset += 5;
    }
  }
  const data = btoa(String.fromCharCode(...bytes.subarray(0, offset)))
    .replaceAll('+', '-').replaceAll('/', '_').replace(/=+$/, '');
  return lookHash(look) + '!n1' + data;
}

export function readNail(hash: string) {
  if (hash.length > 1850) return;
  const match = /^(#look=\w{5}-[a-z0-9]+)!n1([\w-]{11,1800})$/.exec(hash);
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
  let offset = 8;
  while (offset < bytes.length) {
    if (offset + 8 > bytes.length) return;
    const type = bytes[offset];
    const color = '#' + (view.getUint32(offset) & 0xffffff).toString(16).padStart(6, '0');
    const source = view.getInt16(offset + 4);
    const count = view.getUint16(offset + 6);
    offset += 8;
    if (type > 5 + bases.length || offset + count * 5 > bytes.length) return;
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
    for (let i = 0; i < count; i++) {
      const x = view.getUint16(offset) / 32 - 128;
      const y = view.getUint16(offset + 2) / 32 - 128;
      const force = bytes[offset + 4];
      if (x > 728 || y > 1328) return;
      mark.points.push({ x, y, pressure: force === 255 ? undefined : force / 254 });
      offset += 5;
    }
    marks.push(mark);
  }
  if (!marks.length && time === -1) return;
  return { look, time: time === -1 ? undefined : time, marks };
}
