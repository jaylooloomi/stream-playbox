import { describe, expect, it } from 'vitest';
import { pickSelected, validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './music';

describe('marble-loop soundtrack', () => {
  it('passes shared soundtrack validation with no errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('provides exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('selects valid default track and ambient', () => {
    const picked = pickSelected(soundtrack);
    expect(picked.track.id).toBe(soundtrack.selectedTrack);
    expect(picked.ambient.id).toBe(soundtrack.selectedAmbient);
  });
});
