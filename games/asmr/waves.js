// Unit disc, fixed 1/90 s integrator. A damped rim absorbs outgoing waves.
export const size = 96
export class Surface {
  constructor() {
    this.h = new Float32Array(size * size)
    this.v = new Float32Array(this.h.length)
    this.drag = this.h.map((_, i) => {
      const r =
        Math.hypot(
          ((i % size) + 0.5) / size - 0.5,
          (Math.floor(i / size) + 0.5) / size - 0.5,
        ) * 2
      return r > 1 ? 0 : 0.976 - Math.max(0, r - 0.84) * 1.9
    })
  }
  reset() {
    this.v.fill(0)
    this.h.fill(0)
  }
  splash(x, y, force) {
    const u = (x + 1) * size * 0.5 - 0.5,
      w = (y + 1) * size * 0.5 - 0.5
    for (
      let j = Math.max(1, Math.ceil(w) - 5);
      j <= Math.min(size - 2, w + 5);
      j++
    )
      for (
        let i = Math.max(1, Math.ceil(u) - 5);
        i <= Math.min(size - 2, u + 5);
        i++
      ) {
        const d = ((i - u) ** 2 + (j - w) ** 2) * 0.24
        const k = i + j * size
        this.v[k] = Math.max(
          -0.045,
          Math.min(0.045, this.v[k] - force * (1 - d) * Math.exp(-d)),
        )
      }
  }
  step() {
    const { h, v, drag } = this
    for (let j = 1; j < size - 1; j++) {
      const end = (j + 1) * size - 1
      for (let i = j * size + 1; i < end; i++) {
        const lap = h[i - 1] + h[i + 1] + h[i - size] + h[i + size] - 4 * h[i]
        v[i] = (v[i] + 0.32 * lap) * drag[i]
      }
    }
    for (let i = 0; i < h.length; i++) h[i] += v[i]
  }
}
