// Only presentation is held. Neither the simulation nor the next piece pauses.
const profiles = {
  light: {
    label: '輕放',
    tint: 0x95e9ff,
    hold: 12,
    duration: 145,
    press: 0.09,
    kick: 0.036,
    count: 2,
  },
  hard: {
    label: '直落',
    tint: 0xffb847,
    hold: 36,
    duration: 255,
    press: 0.29,
    kick: 0.15,
    count: 10,
  },
  single: {
    label: '消行',
    tint: 0x48ffcb,
    hold: 26,
    duration: 340,
    press: 0.16,
    kick: 0.1,
    count: 9,
  },
  triple: {
    label: '強消',
    tint: 0xffda55,
    hold: 68,
    duration: 440,
    press: 0.34,
    kick: 0.22,
    count: 27,
  },
  cancel: {
    label: '抵銷',
    tint: 0xb899ff,
    hold: 48,
    duration: 370,
    press: -0.13,
    kick: -0.115,
    count: 14,
  },
  rise: {
    label: '頂高',
    tint: 0xff595f,
    hold: 55,
    duration: 420,
    press: -0.21,
    kick: -0.24,
    count: 12,
  },
};
export function contactKind(e) {
  if (e.rise) return 'rise';
  if (e.blocked) return 'cancel';
  if (e.lines >= 3) return 'triple';
  if (e.lines) return 'single';
  return e.hard || e.travel ? 'hard' : 'light';
}
export function contact(e, age) {
  const kind = contactKind(e);
  const p = profiles[kind];
  const t = Math.min(1, Math.max(0, (age - p.hold) / (p.duration - p.hold)));
  const wave = Math.cos(t * 7.6) * (1 - t) ** 3;
  return { ...p, kind, t, force: p.kick * wave, squash: p.press * wave };
}

// Instanced shard paths: shallow contact dust, ballistic chips, horizontal
// splitting, a three-tier fan, converging shield and upward warning chevrons.
export function shards({ event: e, side, age }, emit) {
  const { kind, t, tint, count } = contact(e, age);
  if (t >= 1) return;
  const base = 1 + side * 14,
    center = e.x + e.shape[0].length / 2;
  const fade = 1 - t,
    floor = 16 - e.y - e.shape.length + e.rise;
  const u = 1 - (1 - t) ** 2;
  for (let i = 0; i < count; i++) {
    const dir = i % 2 ? 1 : -1,
      f = ((i * 17 + 3) % 29) / 29;
    let x, y, w, h;
    const band =
      16 -
      (e.rows[kind === 'triple' ? Math.floor(i / 9) : i % e.rows.length] ??
        15) -
      0.5;
    switch (kind) {
      case 'light':
        x = center + dir * (0.44 + u * 0.75);
        y = floor + 0.06 + 0.24 * t * fade;
        w = 0.29;
        h = 0.07;
        break;
      case 'hard':
        x = center + dir * (0.45 + u * (0.8 + f * 2.8));
        y = floor + 0.15 + (3 + f * 5) * t * fade;
        w = 0.12 + f * 0.17;
        h = 0.14;
        break;
      case 'single':
        x = i + 0.5 + (i - 4) * 0.18 * u;
        y = band + (0.5 - f) * 1.9 * u;
        w = 0.79;
        h = 0.38;
        break;
      case 'triple':
        x = (i % 9) + 0.5 + ((i % 9) - 4) * 0.24 * u;
        y = band + (4 + 10 * f) * t * fade;
        w = 0.29 + f * 0.4;
        h = 0.44 - f * 0.22;
        break;
      case 'cancel':
        x = 4.5 + dir * (0.18 + 4 * (1 - u));
        y = band + ((i >> 1) - 3) * 0.35 * (1 - u);
        w = 0.23;
        h = 0.3;
        break;
      case 'rise':
        x = 4.5 + dir * (3.94 + (i % 3) * 0.13);
        y = 0.16 + (i >> 1) * 0.46 + u * 3.2;
        w = 0.52;
        h = 0.16;
        break;
    }
    if (x > 0.08 && x < 8.92 && y > 0 && y < 16)
      emit(
        base + x,
        y,
        w * fade,
        h * fade,
        tint,
        0.94 * fade,
        dir * (kind === 'rise' ? 0.52 : kind === 'light' ? 0 : t * 4 + f * 0.6),
      );
  }
  for (const dir of [-1, 1]) {
    const rail = base + 4.5 + dir * 4.6;
    const length =
      kind === 'triple'
        ? 5
        : kind === 'light'
          ? 0.55
          : kind === 'rise'
            ? 4
            : 2.25;
    const y =
      kind === 'rise'
        ? length / 2 + u * 3
        : Math.min(
            15,
            Math.max(
              length / 2,
              16 - (e.rows[0] ?? e.y + e.shape.length - 1) - 0.5,
            ),
          );
    emit(rail, y, 0.135, length * fade, tint, 0.96 * fade, 0);
  }
}
