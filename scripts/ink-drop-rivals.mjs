import {
  createPair,
  STEP,
  DURATION,
  tick,
  winner,
} from '../games/ink-drop/duel.js';
import { readFileSync, writeFileSync } from 'node:fs';
import { createStory, episode } from '../games/ink-drop/story.js';
const worst = JSON.parse(
  readFileSync('docs/ink-drop/live/holdNew.json', 'utf8'),
).worst;
const table = [];
for (const seed of [
  ...Array.from({ length: 10 }, (_, i) => 37 + i),
  ...worst.map((r) => r.seed),
]) {
  const boards = createPair(0, seed);
  const tail = worst.find((r) => r.seed === seed);
  const start = tail ? +(60 - tail.seconds - tail.end).toFixed(2) : 0;
  const events = [];
  const story = createStory();
  let display = '';
  let leader = 0;
  for (let ms = STEP; ms <= DURATION; ms += STEP) {
    const e = tick(boards, DURATION - ms, [false, false]);
    const diff = boards[0].score - boards[1].score;
    const result = winner(boards, DURATION - ms);
    const sign = Math.sign(diff);
    const flip = sign && leader && sign !== leader;
    if (sign) leader = sign;
    const goal = e && story(boards, e, ms);
    // A countdown alone is not a new story beat.
    const text = episode(goal).replace(/ · \d手$/, '');
    const change = goal && display !== text ? { side: goal.side, text } : null;
    if (e) display = text;
    if (e)
      events.push({
        time: ms / 1000,
        diff,
        flip: !!flip,
        change,
        hits: e.map((h, i) => {
          if (!h) return null;
          const g = boards[i].grid;
          return {
            lines: h.lines,
            sent: h.sent,
            rise: h.rise,
            blocked: h.blocked,
            high: g.filter((r) => r.some(Boolean)).length,
            gap: Math.min(...g.map((r) => r.filter((x) => !x).length)),
          };
        }),
      });
    if (result === null) continue;
    const end = ms / 1000;
    function measure(start, after) {
      const gaps = [],
        highlights = [];
      let last = start;
      for (const p of events.filter((p) => p.time > start)) {
        if (
          p.hits.some((h) => h && (h.sent || h.blocked || h.lines >= 2)) ||
          p.flip ||
          (after && p.change)
        ) {
          highlights.push(p.time);
          if (p.time - last > 8) gaps.push([last, p.time]);
          last = p.time;
        }
      }
      if (end - last > 8) gaps.push([last, end]);
      return { gaps, highlights };
    }
    const measures = [
      measure(start, false),
      measure(start, true),
      measure(0, false),
      measure(0, true),
    ];
    const stats = boards.map((b) => [b.score, b.cleared, b.attacks, b.dead]);
    table.push({ seed, start, end, result, stats, measures, events });
    console.log(
      seed,
      measures
        .map((m) => m.gaps.reduce((n, [a, b]) => n + b - a, 0).toFixed(2))
        .join(' '),
    );
    break;
  }
}
writeFileSync(process.argv[2], JSON.stringify(table));
