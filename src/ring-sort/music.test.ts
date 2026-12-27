import { describe, expect, it } from 'vitest';
import { pickSelected, validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './music';

describe('ring-sort soundtrack', () => {
  it('passes validateSoundtrack with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('has exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('resolves selectedTrack and selectedAmbient to the first candidates', () => {
    const picked = pickSelected(soundtrack);
    expect(picked.track.id).toBe(soundtrack.tracks[0].id);
    expect(picked.ambient.id).toBe(soundtrack.ambients[0].id);
  });
});
