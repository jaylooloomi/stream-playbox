import { describe, expect, it } from 'vitest';
import { validateSoundtrack } from '../../../src/shared/music/engine';
import { soundtrack } from './music.js';

describe('serpent-apex soundtrack', () => {
  it('passes validateSoundtrack with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('contains exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.game).toBe('serpent-apex');
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('uses 32-64 steps and intensity-reactive layers on every track', () => {
    for (const track of soundtrack.tracks) {
      expect(track.steps).toBeGreaterThanOrEqual(32);
      expect(track.steps).toBeLessThanOrEqual(64);
      const hasMinIntensity = track.layers.some((l) => (l.minIntensity ?? 0) > 0);
      expect(hasMinIntensity).toBe(true);
    }
  });
});
