// Simulation randomness must be independent of audio, camera and frame rate.
export function sequence(seed: number) {
  let n = Math.floor(seed * 4294967296) >>> 0;
  return () => {
    n = (Math.imul(n, 1664525) + 1013904223) >>> 0;
    return n / 4294967296;
  };
}

export type Topic = 'split' | 'return' | 'spray';
export interface Question {
  topic: Topic;
  positive: boolean;
  title: string;
}

const prompts = {
  split: ['會碎成多塊嗎？', '壓完還是完整一件嗎？'],
  return: ['卸壓後會彈回一半高度嗎？', '卸壓後仍不到原高一半嗎？'],
  spray: ['右側飛出的碎片較多嗎？', '左側飛出的碎片較多嗎？'],
};

// Select an observable measurement, never the outcome. Shuffle the wording
// in pairs so repeatedly pressing the same button isn't rewarded by a bias
// towards a particular family of objects.
export class Director {
  private recent: Topic[] = [];
  private flips = new Map<Topic, boolean>();
  private bag: number[] = [];

  next(current: number, size: number) {
    if (!this.bag.length) {
      this.bag = Array.from({ length: size }, (_, i) => i);
      for (let i = size - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [this.bag[i], this.bag[j]] = [this.bag[j], this.bag[i]];
      }
    }
    if (this.bag.at(-1) === current) this.bag.unshift(this.bag.pop()!);
    return this.bag.pop()!;
  }

  ask(canScatter: boolean): Question {
    const special = canScatter ? 'spray' : 'return';
    const previous = this.recent[0] === this.recent[1] ? this.recent[0] : null;
    const topic =
      previous === special
        ? 'split'
        : previous === 'split' || Math.random() < 0.66
          ? special
          : 'split';
    this.recent = [topic, ...this.recent.slice(0, 1)];
    const positive = this.flips.get(topic) ?? Math.random() < 0.5;
    if (this.flips.has(topic)) this.flips.delete(topic);
    else this.flips.set(topic, !positive);
    return { topic, positive, title: prompts[topic][positive ? 0 : 1] };
  }
}

export class Observation {
  left = 0;
  right = 0;
  fragments = 0;
  remaining = 100;
  lowest = 100;
  private crossed = new Set<number>();

  // Count a piece only once at the first crossing of either plate edge.
  track(index: number, x: number) {
    if (Math.abs(x) <= 1.85 || this.crossed.has(index)) return;
    this.crossed.add(index);
    if (x > 0) this.right++;
    else this.left++;
  }

  measure(fragments: number, compression: number) {
    this.fragments = fragments;
    this.remaining = fragments ? 0 : Math.round((1 - compression) * 100);
    this.lowest = Math.min(this.lowest, this.remaining);
  }

  judge({ topic, positive }: Question) {
    switch (topic) {
      case 'split':
        return positive === this.fragments > 1;
      case 'return':
        return positive === this.remaining >= 50;
      case 'spray':
        return positive ? this.right > this.left : this.left > this.right;
    }
  }

  get evidence() {
    return this.fragments
      ? `${this.fragments} 塊 · 飛出台面 左 ${this.left} ｜ 右 ${this.right}`
      : `一整件 · 最低 ${this.lowest}% → 卸壓 ${this.remaining}%`;
  }
}
