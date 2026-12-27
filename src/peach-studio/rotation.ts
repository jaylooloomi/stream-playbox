import type { Look } from './look';

type Design = Pick<Look, 'palette' | 'pack' | 'style' | 'paper'>;

// Each activity remembers only design choices, never editable layers or seeds.
export class Rotation {
  private readonly designs: Design[];
  private recent: Design[] = [];

  constructor(private activity: 'case' | 'film' | 'nail' = 'nail') {
    const styles = 4;
    const packs = activity === 'nail' ? 3 : 4;
    this.designs = Array.from({ length: 5 * packs * styles }, (_, i) => ({
      palette: Math.floor(i / (packs * styles)),
      pack: Math.floor(i / styles) % packs,
      style: i % styles,
    }));
  }

  remember({ palette, pack, style, paper }: Design) {
    this.recent.unshift({ palette, pack, style: paper ?? style });
    // Forget before exhausting all choices. Otherwise the single oldest
    // option can force the entire first sequence to repeat forever.
    this.recent.length = Math.min(this.recent.length, 33);
  }

  choose(currentPalette: number, random = Math.random): Design {
    const last = this.recent[0];
    const options: Design[] = [];
    let best = -1;
    for (const design of this.designs) {
      const { palette, pack, style } = design;
      if (palette === currentPalette || palette === last?.palette ||
          pack === last?.pack || style === last?.style) continue;
      const samePair = (d: Design) => d.palette === palette && d.pack === pack;
      const pair = this.recent.findIndex(samePair);
      // At least six pairs remain after the adjacency checks.
      if (pair >= 0 && pair < 5) continue;
      const exact = this.recent.findIndex(d => samePair(d) && d.style === style);
      // Prefer fresh compositions, then vary the palette/pack combination.
      const score = (exact < 0 ? 33 : exact) * 11 + (pair < 0 ? 10 : Math.min(pair, 10));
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
