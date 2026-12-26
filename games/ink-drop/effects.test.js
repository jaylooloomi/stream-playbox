import { it, expect } from 'vitest';
import { sceneTrack } from './effects';
it('changes cues at the final ten seconds and returns to combat on restart', () => {
  expect(
    [60000, 10001, 10000, 20, 60000].map((left) => sceneTrack({ left })),
  ).toEqual(['orbit', 'orbit', 'sprint', 'sprint', 'orbit']);
});
it('gives the foreground puzzle, replay and waiting screen their own themes', () => {
  expect(sceneTrack({ waiting: true, left: 60000 })).toBe('ignition');
  expect(sceneTrack({ result: true, left: 0 })).toBe('brush');
  expect(sceneTrack({ replay: true, left: 20000 })).toBe('brush');
  expect(
    sceneTrack({ puzzle: true, replay: true, result: true, left: 0 }),
  ).toBe('lounge');
});
