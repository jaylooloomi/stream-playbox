import { expect, it } from "vitest";
import { Derby } from "./story";
import { climb, travelTime } from "./motion";

it("keeps both winners possible in successive live races, without jumping slots", () => {
  let state = 2328;
  const random = () =>
    (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296;
  for (const count of [2, 5, 9, 10, 11, 12, 13, 14, 15]) {
    const race = new Derby(random);
    const team = Array.from({ length: count }, (_, id) => ({
      id,
      phase:
        id && count < 10
          ? 2 + (18 * (id - 1)) / (count - 1)
          : (20 * id) / count,
      seed: random() * 6,
    }));
    race.begin(0, 1, Math.min(2, 20 / count));
    const seen = new Set<string>();
    let minDistance = Infinity,
      minAdvance = Infinity,
      maxAdvance = 0;
    const prev = team.map((b) => b.phase);
    const dt = 0.031;
    while (race.round <= 36) {
      const oldRound = race.round,
        kind = race.kind;
      for (const b of team) b.phase = (b.phase + dt) % 20;
      race.advance(team, count, dt);
      if (oldRound !== race.round) expect(race.kind).not.toBe(kind);
      const locations = [];
      for (const b of team) {
        const t = race.phase(b),
          old = prev[b.id];
        const delta = t - old + (old > 19 && t < 1 ? 20 : 0);
        minAdvance = Math.min(minAdvance, delta);
        maxAdvance = Math.max(maxAdvance, delta);
        if (old < 10 && t >= 10) race.finish(b.id);
        prev[b.id] = t;
        if (t >= 10) continue;
        const pose = climb(travelTime(t, b.seed, 1, b.id, count), b.seed, 1);
        const action = race.pose(b.id, (pose.x + 4) / 0.8);
        pose.z += action?.z ?? 0;
        for (const other of locations) {
          minDistance = Math.min(
            minDistance,
            Math.hypot(other.x - pose.x, other.z - pose.z),
          );
        }
        locations.push(pose);
      }
      if (race.winner >= 0)
        seen.add(race.kind + "-" + (race.winner === race.front));
      if (race.progress > 22) throw Error("missed a start");
    }
    expect(minAdvance).toBeGreaterThan(0);
    expect(maxAdvance).toBeLessThan(dt * 2.1);
    expect(minDistance).toBeGreaterThan(0.67);
    expect(seen.size).toBe(6);
  }
});
