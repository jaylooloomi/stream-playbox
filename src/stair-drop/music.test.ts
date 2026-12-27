import { describe, expect, it } from 'vitest';
import { pickSelected, validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './music';

describe('stair-drop soundtrack', () => {
  it('passes validateSoundtrack with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('has exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.game).toBe('stair-drop');
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('uses 32-64 steps and minIntensity layers on every track', () => {
    for (const track of soundtrack.tracks) {
      expect(track.steps).toBeGreaterThanOrEqual(32);
      expect(track.steps).toBeLessThanOrEqual(64);
      expect(track.layers.some((l) => (l.minIntensity ?? 0) > 0)).toBe(true);
    }
  });

  it('picks the first candidates as default selection', () => {
    const selected = pickSelected(soundtrack);
    expect(selected.track.id).toBe(soundtrack.tracks[0].id);
    expect(selected.ambient.id).toBe(soundtrack.ambients[0].id);
  });
});
