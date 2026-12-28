// Recipe order matches props.ts. Each material uses a different excitation
// and decay model, rendered once per stage, then pitched and panned live.
export const families = [
  'melon',
  'fruit',
  'fruit',
  'fruit',
  'fruit',
  'fruit',
  'fruit',
  'fruit',
  'fruit',
  'wood',
  'foam',
  'foam',
  'foam',
  'tile',
  'egg',
  'fruit',
  'foam',
  'tile',
  'foam',
  'ice',
  'rubber',
  'rubber',
  'plastic',
  'rubber',
  'wood',
  'plastic',
  'plastic',
  'rubber',
  'plastic',
  'rubber',
  'paper',
  'foam',
  'can',
  'glass',
  'tile',
  'paper',
  'paper',
  'foam',
  'tile',
  'phone',
  'rubber',
  'tile',
  'steel',
  'wood',
  'steel',
  'steel',
  'tile',
  'plastic',
  'steel',
  'steel',
] as const;
type Family = (typeof families)[number];
export const rate = 22050;
export function synth(family: Family, stage: number, rand = Math.random) {
  const release = stage === 2,
    critical = stage === 1;
  const wave = new Float32Array(
    Math.ceil(rate * (release ? 1.22 : critical ? 0.36 : 0.55)),
  );
  const pitch = [0.67, 1.18, 1][stage];
  // Decaying resonators with exponential pitch slide and filtered friction.
  function grain(
    at: number,
    hz: number,
    end: number,
    life: number,
    gain: number,
    noise = 0,
    square = false,
  ) {
    const start = Math.floor(at * rate),
      n = Math.min(Math.floor(life * rate), wave.length - start);
    let phase = 0,
      rough = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n,
        f = pitch * (end + (hz - end) * (1 - t) ** 3);
      phase += (2 * Math.PI * f) / rate;
      rough += (rand() * 2 - 1 - rough) * Math.min(1, (f * 5) / rate);
      const tone = square ? Math.sign(Math.sin(phase)) : Math.sin(phase);
      wave[start + i] +=
        gain *
        Math.min(1, i / 14) *
        (1 - t) ** 3 *
        ((1 - noise) * tone + noise * rough);
    }
  }
  const count = release ? 16 : critical ? 5 : 3;
  const span = release ? 0.73 : critical ? 0.17 : 0.38;
  for (let j = 0; j < count; j++) {
    const at = j === 0 ? 0 : ((j + rand() * 0.7) * span) / count;
    const r = rand(),
      g = 1 - (0.65 * j) / count;
    switch (family) {
      case 'fruit':
      case 'melon':
      case 'egg':
        grain(at, 210 + r * 560, 65 + r * 125, 0.12, g, 0.46);
        grain(at, 480 + r * 380, 1200 + r * 1450, 0.068, g * 0.65, 0.12);
        if (!j && family === 'melon')
          grain(0, release ? 270 : 160, 42, 0.5, 2.2, 0.27);
        break;
      case 'phone':
        if (j < 4) grain(at, 3100, 710, 0.055, g, 0.85);
        if (j % 2 === 0)
          grain(
            at,
            release ? 1360 / (1 + j / 3) : 880,
            release ? 180 : 880,
            0.13,
            g * 0.53,
            0.04,
            true,
          );
        break;
      case 'paper':
        for (let k = 0; k < 7; k++)
          grain(at + k * 0.006, 6500, 2900, 0.024, g * (0.3 + rand()), 1);
        break;
      case 'ice':
        grain(at, 4100 + r * 2600, 1900 + r * 1500, 0.057, 0.7 * g, 0.6);
        grain(at, 2150 + r * 2850, 2150 + r * 2850, 0.24, g * 0.42);
        break;
      case 'tile':
      case 'glass':
        if (!j) grain(0, 3200, 580, 0.13, 1.5, 0.91);
        if (j % 3 === 0)
          for (const ratio of [1, 1.65, 2.54]) {
            const f =
              (family === 'glass' ? 1730 : 690) * (1 + r * 0.18) * ratio;
            grain(at, f, f, release ? 0.62 : 0.32, g / ratio, 0.05);
          }
        break;
      case 'wood':
        grain(at, 230 + r * 130, 145, 0.105, g, 0.36);
        grain(at, 1850, 470, 0.047, g * 0.95, 0.88);
        if (!j) {
          grain(0, 175, 91, 0.4, 1.6, 0.22);
          grain(0.14, 195, 126, 0.26, 1.2, 0.31);
        }
        break;
      case 'foam':
        if (!j) grain(0, 2200, 300, 0.85, 1, 1);
        grain(at, 520 + r * 220, 170, 0.14, g * 0.32, 0.26);
        grain(at, 1200, 310, 0.38, g * 0.33, 1);
        break;
      case 'rubber':
        if (!j) {
          grain(0, 1300, 90, 0.52, 1, 1);
          grain(0, 170, 61, 0.4, 0.5, 0.3);
        }
        if (j % 5 === 0)
          grain(
            at,
            release ? 680 : 260,
            release ? 132 : 780,
            0.23,
            g * 0.6,
            0.06,
          );
        break;
      case 'plastic':
        grain(at, 740 + r * 300, 370, 0.055, g, 0.29);
        if (j % 5 === 0) grain(at, 350, 690, 0.11, g * 0.42, 0.18);
        if (!j) grain(0, 430, 217, 0.18, 1.1, 0.2);
        break;
      case 'steel':
      case 'can':
        if (j % 4 === 0)
          for (const f of [352, 923, 2243])
            grain(at, f, f, 0.77, g * 0.54, 0.08);
        grain(at, 1200, 510, 0.052, g, 0.88);
    }
  }
  if (family === 'foam')
    for (let i = 0; i < wave.length; i++)
      wave[i] *= Math.min(1, i / (rate * 0.15));
  let peak = 0;
  for (const v of wave) peak = Math.max(peak, Math.abs(v));
  for (let i = 0; i < wave.length; i++)
    wave[i] *= (family === 'foam' ? 0.26 : 0.68) / Math.max(0.1, peak);
  return wave;
}
