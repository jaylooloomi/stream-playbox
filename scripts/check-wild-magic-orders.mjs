import { following } from "../games/wild-magic/seasons.js";
import { shrinePlan } from "../games/wild-magic/shrines.js";
import assert from "node:assert/strict";
const order = (seed) =>
  shrinePlan(seed)
    .sort((a, b) => a.order - b.order)
    .map((s) => s.i)
    .join("");
let seed = 0,
  last = order(seed),
  changed = 0;
for (let i = 0; i < 1000000; i++) {
  seed = following(seed);
  const sites = shrinePlan(seed);
  if (sites.some((s) => s.order === -1)) changed++;
  const next = sites
    .sort((a, b) => a.order - b.order)
    .map((s) => s.i)
    .join("");
  assert.notEqual(next, last, "repeated route at " + seed);
  last = next;
}
assert.equal(seed, 0);
console.log({ changed, adjacentPairs: 1000000 });
