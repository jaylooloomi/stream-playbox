import { describe, it, expect } from 'vitest';
import { Vector3 } from 'three';
import { sculpt, rest } from './statues';
import { choreography, styles } from './motion';
import { sampleMatch, type Sample } from './samples';
describe('weapon choreography', () => {
  for (const id of Object.keys(styles) as Sample[]) {
    it(
      id + ' captures legally, strikes and returns to its original pose',
      () => {
        const { game, from, to } = sampleMatch(id);
        const actor = sculpt(game.get(from)!);
        rest(actor);
        const action = choreography(actor);
        expect(action.key).toBe(id);
        expect(game.move({ from, to }).isCapture()).toBe(true);
        const snapshot = () =>
          [
            actor.body,
            ...actor.arms,
            actor.grip,
            actor.offhand,
            ...actor.legs.flatMap((l) => [l.leg, l.knee]),
          ].flatMap((j) => [
            ...j.position.toArray(),
            ...j.quaternion.toArray(),
          ]);
        const initial = snapshot();
        action.walk(0.31, 2);
        expect(snapshot()).not.toEqual(initial);
        actor.root.position.y = 0;
        action.attack(-action.style.swingTime);
        const wind = snapshot();
        action.attack(0);
        expect(snapshot()).not.toEqual(wind);
        const impact = actor.grip.localToWorld(
          new Vector3(0, action.style.tip, 0),
        );
        if (actor.type !== 'b') {
          expect(Math.abs(impact.x)).toBeLessThan(0.23);
          expect(Math.abs(impact.z - action.style.reach)).toBeLessThan(0.2);
          expect(impact.y).toBeGreaterThan(0.3);
          expect(impact.y).toBeLessThan(1.07);
        }
        expect(impact.z).toBeGreaterThan(0);
        action.attack(0.15);
        action.reset();
        expect(snapshot()).toEqual(initial);
      },
    );
  }
});
