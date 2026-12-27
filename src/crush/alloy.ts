import * as T from 'three';

// Precompute an original softbox reflection for the machine housing. Sampling a
// view-space normal avoids running the full environment shader on every tooth.
function studio() {
  const n = 192;
  const data = new Uint8Array(n * n * 4);
  for (let j = 0; j < n; j++)
    for (let i = 0; i < n; i++) {
      const x = (2 * i) / n - 1,
        y = (2 * j) / n - 1;
      const z = Math.sqrt(Math.max(0, 1 - x * x - y * y));
      const rail = Math.exp(-((Math.abs(x) - 0.53) ** 2) * 85);
      const edge = (1 - z) ** 3;
      const strip = Math.exp(-((x + 0.28) ** 2) * 230);
      const sky =
        0.5 + 0.44 * Math.max(0, y) + 0.19 * rail + 0.24 * strip + 0.22 * edge;
      const key = sky + 0.26 * Math.exp(-((y - 0.39) ** 2) * 48);
      const k = 4 * (i + j * n);
      data[k] = Math.min(255, key * 244);
      data[k + 1] = Math.min(255, key * 250);
      data[k + 2] = Math.min(255, key * 261);
      data[k + 3] = 255;
    }
  const texture = new T.DataTexture(data, n, n);
  texture.colorSpace = T.SRGBColorSpace;
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}
const matcap = studio();
export function alloy(color: number, map: T.Texture | null = null) {
  return new T.MeshMatcapMaterial({ color, matcap, map });
}
