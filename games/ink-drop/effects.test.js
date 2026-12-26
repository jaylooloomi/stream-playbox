import { it, expect } from 'vitest';
import { sceneTrack, resultEffect } from './effects';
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

it('uses the human perspective for solo and a neutral draw in every mode', () => {
  for (const mode of [0, 1, 2]) {
    expect(resultEffect(mode, -1)).toBe('draw');
    expect(resultEffect(mode, 0)).toBe('win');
    expect(resultEffect(mode, 1)).toBe(mode === 1 ? 'loss' : 'win');
  }
});
