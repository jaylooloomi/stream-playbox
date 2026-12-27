import { describe, expect, it } from 'vitest';
import { validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './snack-sneak';

describe('snack-sneak soundtrack', () => {
  it('passes validateSoundtrack with zero errors', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('contains exactly 5 tracks and 5 ambients with unique ids', () => {
    expect(soundtrack.game).toBe('snack-sneak');
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);
    expect(new Set(soundtrack.tracks.map((t) => t.id)).size).toBe(5);
    expect(new Set(soundtrack.ambients.map((a) => a.id)).size).toBe(5);
  });
});
