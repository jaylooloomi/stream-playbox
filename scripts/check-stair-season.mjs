import { build } from "esbuild";
import assert from "node:assert/strict";
const { outputFiles } = await build({
  stdin: {
    resolveDir: "src/stair-loop",
    contents:
      'export {Derby} from "./story";export {travelTime} from "./motion";export {names} from "./stars";',
  },
  bundle: true,
  platform: "node",
  format: "esm",
  write: false,
});
const { Derby, travelTime, names } = await import(
  "data:text/javascript;base64," +
    Buffer.from(outputFiles[0].contents).toString("base64")
);
const trials = 10000;
let state = 1;
function random() {
  return (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
}
const race = new Derby(random);
const team = Array.from({ length: 15 }, (_, id) => ({
  phase: (id * 20) / 15,
  id,
  last: (id * 20) / 15,
  seed: random() * 6,
}));
const plays = new Array(15).fill(0);
const results = [];
race.begin(0, 1, 20 / 15);
const dt = ((1 / 60) * 100) / 52;
let previous = 0;
while (results.length < trials) {
  for (const b of team) {
    b.phase = (b.phase + dt) % 20;
    if (b.phase < dt) b.seed = random() * 6;
  }
  race.advance(team, 15, dt);
  if (race.progress > 22) throw Error("stalled");
  for (const b of team) {
    const t = travelTime(race.phase(b), b.seed, 0.6, b.id, 15);
    if (b.last < 10 && t >= 10) race.finish(b.id);
    b.last = t;
  }
  if (race.winner !== -1 && race.round !== previous) {
    previous = race.round;
    const { rear, front, round, revenge, winner } = race;
    plays[rear]++;
    plays[front]++;
    if (
      results.slice(-4).some((r) => r.includes(rear) && r.includes(front)) &&
      revenge < 0
    )
      throw Error("repeat");
    results.push([rear, front]);
  }
}
const rate = plays.map((n, i) => (100 * race.wins[i]) / n);

const spread = Math.max(...rate) - Math.min(...rate);
const pairs = new Set(results.map((r) => r.slice().sort().join())).size;
console.log(
  JSON.stringify(
    {
      seed: 1,
      trials,
      spread,
      pairs,
      standings: plays.map((entries, i) => ({
        name: names[i],
        entries,
        wins: race.wins[i],
        percent: rate[i],
      })),
    },
    null,
    2,
  ),
);
assert.ok(spread <= 6);
assert.equal(
  plays.reduce((a, b) => a + b),
  2 * trials,
);
assert.equal(
  race.wins.reduce((a, b) => a + b),
  trials,
);
