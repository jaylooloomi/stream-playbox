const KEY = 'crush_lab_light';
// Multisampling can't change after the context exists, so decide up front:
// by GPU family, or because this device had to step down on an earlier visit.
export function modest(gpu: string) {
  return /GeForce (GT|G|8|9)\s?\d|GT [1-7]\d0|HD Graphics|SwiftShader|Basic Render|Mali-[4T]|Adreno \(TM\) [1-5]\d\d/i.test(
    gpu,
  );
}
export function smooth() {
  try {
    if (localStorage.getItem(KEY)) return false;
  } catch {
    /* Storage is optional. */
  }
  const gl = document.createElement('canvas').getContext('webgl');
  const info = gl?.getExtension('WEBGL_debug_renderer_info');
  const name = info
    ? String(gl!.getParameter(info.UNMASKED_RENDERER_WEBGL))
    : '';
  gl?.getExtension('WEBGL_lose_context')?.loseContext();
  return devicePixelRatio < 2 && !modest(name);
}
export function remember() {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* Storage is optional. */
  }
}
// Watches real frame pacing and steps down once when a device can't keep up.
// Brief stalls (tab switch, another program) are not treated as a slow GPU.
export class Governor {
  level = 0;
  private slow = 0;
  private seen = 0;
  constructor(private limit = 2) {}
  // Returns true when the level changed.
  sample(ms: number) {
    if (ms > 250 || ms <= 0) return false;
    this.seen++;
    if (ms > 21) this.slow++;
    if (this.seen < 150) return false;
    const poor = this.slow > 60;
    this.seen = this.slow = 0;
    if (!poor || this.level >= this.limit) return false;
    this.level++;
    return true;
  }
}
