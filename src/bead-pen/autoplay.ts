import { greetings, names } from './art';
import { shuffle } from './quiz';
import type { Item } from './playlist';

const reactions = ['WOW', 'GG', 'CAT', 'YAY', 'OK', 'WIN', 'GLHF', 'GGWP'];

// Finish each pool before repeating. Shuffle the remainder of a new pool
// behind any items already selected for this set of three.
function rotation<T>(words: T[], random: () => number, size = 3) {
  let pool: T[] = [];
  return () => {
    const picked = pool.splice(0, size);
    if (picked.length < size) {
      pool = shuffle(words, random).sort(
        (a, b) => Number(picked.includes(a)) - Number(picked.includes(b)),
      );
      picked.push(...pool.splice(0, size - picked.length));
    }
    return picked;
  };
}

export function autoplay(random = Math.random) {
  const greet = rotation(greetings, random);
  const react = rotation(reactions, random);
  const draw = rotation(names.map((_, i) => i), random, 16);
  let previous: Item = '73';
  const queue: Item[] = [];
  const kind = (item: Item) =>
    typeof item === 'number' ? 'shape' : /^\d+$/.test(item) ? 'number' : 'text';

  return () => {
    if (!queue.length) {
      const shapes = shuffle(draw(), random);
      const words = shuffle(
        ['HI', 'LOVE', '星', '福', 'GO', ...greet(), ...react()],
        random,
      );
      const numbers = shuffle(
        Array.from({ length: 990 }, (_, i) => String(i + 10)),
        random,
      );
      // Ten short groups, each with one number, one word and one shape.
      // Insert the remaining six shapes and one word in distinct groups.
      const extras = shuffle<Item | undefined>(
        [...shapes.splice(10), words.pop(), undefined, undefined, undefined],
        random,
      );
      for (const extra of extras) {
        const group = shuffle<Item>(
          [numbers.pop()!, words.pop()!, shapes.pop()!],
          random,
        );
        const last = kind(queue.at(-1) ?? previous);
        if (kind(group[0]) === last) group.reverse();
        if (extra !== undefined) {
          const slots = [1, 2, 3].filter(
            (i) =>
              kind(group[i - 1]) !== kind(extra) &&
              (i === 3 || kind(group[i]) !== kind(extra)),
          );
          group.splice(slots[Math.floor(random() * slots.length)], 0, extra);
        }
        queue.push(...group);
      }
    }
    previous = queue.shift()!;
    return previous;
  };
}
