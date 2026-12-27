import type { Look } from './look';

type Design = Pick<Look, 'palette' | 'pack' | 'style'>;
const designs = Array.from({ length: 45 }, (_, i) => ({
  palette: Math.floor(i / 9),
  pack: Math.floor(i / 3) % 3,
  style: i % 3,
}));

// Each activity remembers only design choices, never editable layers or seeds.
export class Rotation {
  private recent: Design[] = [];

  remember({ palette, pack, style }: Design) {
    this.recent.unshift({ palette, pack, style });
    // Forget before exhausting all 45 choices. Otherwise the single oldest
    // option can force the entire first sequence to repeat forever.
    this.recent.length = Math.min(this.recent.length, 33);
  }

  choose(currentPalette: number, random = Math.random): Design {
    const last = this.recent[0];
    const options: Design[] = [];
    let best = -1;
    for (const design of designs) {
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
    return options[Math.floor(random() * options.length)];
  }
}
