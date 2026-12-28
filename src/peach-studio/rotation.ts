import type { Look } from './look';

type Design = Pick<Look, 'palette' | 'pack' | 'style' | 'paper'>;

function repeatingPack(history: readonly number[]) {
  // A repeat of length three is already excluded by per-activity history.
  for (const period of [2, 4]) {
    if (history.length < 2 * period - 1) continue;
    let i = 1;
    while (i < period && history.at(-i) === history.at(-i - period)) i++;
    if (i === period) return history.at(-period);
  }
}

// Each activity remembers only design choices, never editable layers or seeds.
export class Rotation {
  private readonly designs: Design[];
  private recent: Design[] = [];

  constructor(private activity: 'case' | 'film' | 'nail' = 'nail', private theme?: number) {
    const styles = 4;
    const packs = 4;
    this.designs = Array.from({ length: 5 * packs * styles }, (_, i) => ({
      palette: Math.floor(i / (packs * styles)),
      pack: Math.floor(i / styles) % packs,
      style: i % styles,
    }));
  }

  setTheme(theme?: number) {
    this.theme = theme;
    if (theme !== undefined) this.recent.length = Math.min(this.recent.length, 12);
  }

  remember({ palette, pack, style, paper }: Design) {
    this.recent.unshift({ palette, pack, style: paper ?? style });
    // Forget before exhausting all choices. Otherwise the single oldest
    // option can force the entire first sequence to repeat forever.
    this.recent.length = Math.min(this.recent.length, this.theme === undefined ? 33 : 12);
  }

  choose(currentPalette: number, random = Math.random, broadcast: readonly number[] = []): Design {
    const previousPack = broadcast.at(-1);
    const repeat = this.theme === undefined ? repeatingPack(broadcast) : undefined;
    const last = this.recent[0];
    const options: Design[] = [];
    let best = -1;
    for (const design of this.designs) {
      const { palette, pack, style } = design;
      // Two packs and three palettes remain even after excluding the last
      // activity and last broadcast look. Five recent pairs cannot block all six.
      if (this.theme === undefined ? pack === previousPack : pack !== this.theme) continue;
      if (palette === currentPalette || palette === last?.palette ||
          (this.theme === undefined && pack === last?.pack) || style === last?.style) continue;
      const samePair = (d: Design) => d.palette === palette && d.pack === pack;
      const pair = this.recent.findIndex(samePair);
      // With a fixed theme only three palettes may remain after exclusions.
      if (pair >= 0 && pair < (this.theme === undefined ? 5 : 2)) continue;
      const exact = this.recent.findIndex(d => samePair(d) && d.style === style);
      // Prefer fresh compositions, then vary the palette/pack combination.
      const freshness = (exact < 0 ? 33 : exact) * 11 + (pair < 0 ? 10 : Math.min(pair, 10));
      // Only break ties. Never exhaust choices or sacrifice a fresher design.
      const score = freshness - (pack === repeat ? 0.5 : 0);
      if (score < best) continue;
      if (score > best) options.length = 0;
      best = score;
      options.push(design);
    }
    const choice = options[Math.floor(random() * options.length)];
    // The recipe's style selects a sticker deck. The fourth wallpaper
    // already has a separate override in the existing link format.
    return this.activity === 'film' && choice.style === 3
      ? { ...choice, style: 0, paper: 3 } : choice;
  }
}
