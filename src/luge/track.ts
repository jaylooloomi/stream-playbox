import * as T from "three";

// Road, shoulders and barriers share one reusable buffer. Each strip has two
// flat-shaded triangles, including the non-planar sections beside the forks.
export class TrackSurface {
  readonly geometry = new T.BufferGeometry();
  private count = 0;
  private rows = new Uint32Array(1080);
  // Mark build rows explicitly: fork markings can span several metres and
  // different rows can contain different numbers of triangles.
  markRow(s: number) {
    this.rows[s + 40] = this.count;
  }
  frameAt(s: number) {
    const index = Math.floor(s) + 40;
    // Leave room behind the focus for the elevated camera and wide banks.
    const first =
      this.rows[T.MathUtils.clamp(index - 110, 0, this.rows.length - 1)];
    // At 540 m exponential fog has already mixed in over 99% haze.
    const end =
      index + 540 < this.rows.length ? this.rows[index + 540] : this.count;
    this.geometry.setDrawRange(first, end - first);
  }
  private positions: T.BufferAttribute;
  private normals: T.BufferAttribute;
  private colors: T.BufferAttribute;
  private uv: T.BufferAttribute;
  private palette = new Map<number, T.Color>();
  private baseX = new Float64Array(1081);
  private baseY = new Float64Array(1081);
  private split = new Float64Array(1081);
  constructor(capacity = 24576) {
    const attribute = (name: string, size: number) => {
      const a = new T.BufferAttribute(
        new Float32Array(6 * capacity * size),
        size,
      ).setUsage(T.DynamicDrawUsage);
      this.geometry.setAttribute(name, a);
      return a;
    };
    this.positions = attribute("position", 3);
    this.normals = attribute("normal", 3);
    this.colors = attribute("color", 3);
    this.uv = attribute("uv", 2);
  }
  begin(point: (s: number) => T.Vector3, gap: (s: number) => number) {
    this.count = 0;
    for (let i = 0; i < this.baseX.length; i++) {
      const p = point(i - 40);
      this.baseX[i] = p.x;
      this.baseY[i] = p.y;
      this.split[i] = gap(i - 40);
    }
  }
  private write(i: number, x: number, y: number, z: number, col: T.Color) {
    this.positions.setXYZ(i, x, y, z);
    this.colors.setXYZ(i, col.r, col.g, col.b);
    this.uv.setXY(i, x / 5, z / 5);
  }
  private normal(i: number) {
    const p = this.positions.array,
      j = i * 3;
    const ax = p[j + 3] - p[j],
      ay = p[j + 4] - p[j + 1],
      az = p[j + 5] - p[j + 2];
    const bx = p[j + 6] - p[j],
      by = p[j + 7] - p[j + 1],
      bz = p[j + 8] - p[j + 2];
    const x = ay * bz - az * by,
      y = az * bx - ax * bz,
      z = ax * by - ay * bx;
    const inv = 1 / (Math.sqrt(x * x + y * y + z * z) || 1);
    for (let k = i; k < i + 3; k++)
      this.normals.setXYZ(k, x * inv, y * inv, z * inv);
  }
  strip(
    s: number,
    a: number,
    b: number,
    y: number,
    h: number,
    c: number,
    endHeight = h,
    farStart = y,
  ) {
    const i = this.count,
      j = s + 40;
    if (i + 6 > this.positions.count || j < 0 || j + 1 >= this.baseX.length)
      throw new RangeError("Track buffer capacity exceeded");
    let color = this.palette.get(c);
    if (!color) {
      color = new T.Color(c);
      this.palette.set(c, color);
    }
    const left = this.baseX[j] + a + Math.sign(a) * this.split[j];
    const right = this.baseX[j] + b + Math.sign(b) * this.split[j];
    const farLeft = this.baseX[j + 1] + a + Math.sign(a) * this.split[j + 1];
    const farRight = this.baseX[j + 1] + b + Math.sign(b) * this.split[j + 1];
    const near = this.baseY[j],
      far = this.baseY[j + 1];
    this.write(i, left, near + y, -s, color);
    this.write(i + 1, right, near + h, -s, color);
    this.write(i + 2, farRight, far + endHeight, -s - 1, color);
    this.write(i + 3, left, near + y, -s, color);
    this.write(i + 4, farRight, far + endHeight, -s - 1, color);
    this.write(i + 5, farLeft, far + farStart, -s - 1, color);
    this.normal(i);
    this.normal(i + 3);
    this.count += 6;
  }
  // Smooth the two triangles across a bank using the same gradient on
  // either side of each edge. The strip order is left-near, right-near,
  // right-far, left-near, right-far, left-far.
  bankNormals(a: T.Vector3, b: T.Vector3, c: T.Vector3, d: T.Vector3) {
    const i = this.count - 6;
    this.normals.setXYZ(i, a.x, a.y, a.z);
    this.normals.setXYZ(i + 1, b.x, b.y, b.z);
    this.normals.setXYZ(i + 2, c.x, c.y, c.z);
    this.normals.setXYZ(i + 3, a.x, a.y, a.z);
    this.normals.setXYZ(i + 4, c.x, c.y, c.z);
    this.normals.setXYZ(i + 5, d.x, d.y, d.z);
  }
  finish() {
    this.geometry.setDrawRange(0, this.count);
    for (const a of [this.positions, this.normals, this.colors, this.uv]) {
      a.clearUpdateRanges();
      a.addUpdateRange(0, this.count * a.itemSize);
      a.needsUpdate = true;
    }
  }
}
