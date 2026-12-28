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

it("announces a real rematch, tracks wins and keeps audience choices out of physics", () => {
  function run(withSupport: boolean) {
    let state = 42;
    const race = new Derby(
      () =>
        (state = (Math.imul(state, 1664525) + 1013904223) >>> 0) / 4294967296,
    );
    const birds = Array.from({ length: 15 }, (_, id) => ({
      id,
      phase: (id * 20) / 15,
    }));
    race.begin(0, 1, 20 / 15);
    const history: {
      key: string;
      winner: number;
      loser: number;
      kind: number;
    }[] = [];
    const dt = 0.07;
    let revenges = 0,
      selected = 0;
    const total = Array(15).fill(0),
      streaks = Array(15).fill(0);
    for (let i = 0; history.length < 60 && i < 20000; i++) {
      const prev = birds.map((b) => race.phase(b));
      if (withSupport && race.next && race.nextSupport === -1)
        expect(race.back(race.next.front)).toBe(true);
      if (withSupport && race.open && race.support < 0)
        expect(race.back(race.rear)).toBe(true);
      for (const b of birds) b.phase = (b.phase + dt) % 20;
      race.advance(birds, 15, dt);
      for (const b of birds)
        if (prev[b.id] < 10 && race.phase(b) >= 10) race.finish(b.id);
      if (race.winner < 0 || history.length === race.round) continue;
      const key = [race.rear, race.front].sort().join("/");
      if (race.revenge >= 0) {
        expect(history.at(-1)?.loser).toBe(race.revenge);
        expect(history.at(-1)?.key).toBe(key);
        revenges++;
      } else expect(history.slice(-4).some((r) => r.key === key)).toBe(false);
      const loser = race.winner === race.rear ? race.front : race.rear;
      expect(race.kind).not.toBe(history.at(-1)?.kind);
      if (race.support >= 0) selected++;
      expect(race.back(loser)).toBe(false);
      total[race.winner]++;
      streaks[loser] = 0;
      streaks[race.winner]++;
      history.push({ key, winner: race.winner, loser, kind: race.kind });
    }
    expect(selected).toBe(withSupport ? 60 : 0);
    expect(history).toHaveLength(60);
    expect(revenges).toBeGreaterThan(0);
    expect([...race.wins]).toEqual(total);
    expect([...race.streaks]).toEqual(streaks);
    return history;
  }
  expect(run(true)).toEqual(run(false));
});
