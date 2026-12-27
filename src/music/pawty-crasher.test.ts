import { describe, expect, it } from 'vitest';
import { validateSoundtrack } from '../shared/music/engine';
import { soundtrack } from './pawty-crasher';

describe('pawty-crasher soundtrack', () => {
  it('通過共用配樂引擎規格驗證', () => {
    expect(validateSoundtrack(soundtrack)).toEqual([]);
  });

  it('包含 5 首不重複的情境 BGM 與 5 組不重複的環境音', () => {
    expect(soundtrack.game).toBe('pawty-crasher');
    expect(soundtrack.tracks).toHaveLength(5);
    expect(soundtrack.ambients).toHaveLength(5);

    const trackIds = new Set(soundtrack.tracks.map((t) => t.id));
    const ambientIds = new Set(soundtrack.ambients.map((a) => a.id));
    expect(trackIds.size).toBe(5);
    expect(ambientIds.size).toBe(5);
  });

  it('每首 BGM 皆具備 32–64 步且含強度動態分層（minIntensity）', () => {
    for (const track of soundtrack.tracks) {
      expect(track.steps).toBeGreaterThanOrEqual(32);
      expect(track.steps).toBeLessThanOrEqual(64);
      expect(track.layers.some((l) => (l.minIntensity ?? 0) > 0)).toBe(true);
    }
  });
});
