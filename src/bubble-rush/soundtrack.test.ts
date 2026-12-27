import { describe, expect, it } from 'vitest';
import { pickSelected, validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './soundtrack';

describe('bubble-rush soundtrack', () => {
  it('passes validateSoundtrack with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('contains exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('uses 32-64 steps and intensity-gated layers on every track', () => {
    for (const track of soundtrack.tracks) {
      expect(track.steps).toBeGreaterThanOrEqual(32);
      expect(track.steps).toBeLessThanOrEqual(64);
      expect(track.layers.some((l) => (l.minIntensity ?? 0) > 0)).toBe(true);
    }
  });

  it('includes random event layers in every ambient and selects judge winners', () => {
    for (const ambient of soundtrack.ambients) {
      expect(ambient.layers.some((l) => l.kind === 'event')).toBe(true);
    }
    const picked = pickSelected(soundtrack);
    expect(picked.track.id).toBe('pop-arcade-rush');
    expect(picked.ambient.id).toBe('nightmarket-arcade');
  });
});
