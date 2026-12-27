import { describe, expect, it } from 'vitest';
import { pickSelected, validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './music';

describe('cat-bank soundtrack', () => {
  it('passes shared soundtrack validation with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('has exactly 5 distinct tracks and 5 distinct ambients', () => {
    expect(soundtrack.game).toBe('cat-bank');
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });

  it('resolves selectedTrack and selectedAmbient to the judge-selected candidates', () => {
    const picked = pickSelected(soundtrack);
    expect(picked.track.id).toBe('toybox-ragtime');
    expect(picked.ambient.id).toBe('retro-toy-shop');
  });
});
