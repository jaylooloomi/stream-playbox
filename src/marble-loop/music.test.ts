import { describe, expect, it } from 'vitest';
import { AMBIENCE_IDS, MUSIC_IDS, THEMES, barNotes, chord } from './themes';
import { cleanSettings } from './soundSettings';

describe('marble loop music', () => {
  it.each(MUSIC_IDS)('%s has complete phrases in key, with strong beats that fit the chord', (id) => {
    const t = THEMES[id];
    for (const part of [t.phrases.A, t.phrases.B]) {
      expect(part).toHaveLength(t.chords.length);
      part.forEach((line, bar) => {
        const notes = barNotes(line);
        expect(notes).toHaveLength(t.steps);
        const c = chord(t.chords[bar]);
        // 和弦音，加上 6、7、9、13 度這些常見延伸音
        const fits = [...c.tones, 2, 9, 11, 10].map((n) => (n + c.root) % 12);
        notes.forEach((n, i) => {
          if (n === null) return;
          expect(t.scale, `${id} 第 ${bar + 1} 小節`).toContain(n % 12);
          if (i === 0) expect(fits, `${id} 第 ${bar + 1} 小節第一拍`).toContain(n % 12);
        });
      });
    }
  });

  it('pairs each style with its own ambience', () => {
    expect(new Set(MUSIC_IDS.map((id) => THEMES[id].ambience)).size).toBe(AMBIENCE_IDS.length);
  });
});

describe('sound settings', () => {
  it('falls back safely on unknown or damaged values', () => {
    const d = cleanSettings(null);
    expect(d).toMatchObject({ music: 'auto', ambience: 'auto' });
    expect(cleanSettings({ music: 'nope', ambience: 3, musicVolume: 9, ambienceVolume: NaN })).toEqual({ ...d, musicVolume: 1 });
    expect(cleanSettings({ music: 'caper', ambience: 'off', musicVolume: 0, ambienceVolume: 0.2 })).toEqual({ music: 'caper', ambience: 'off', musicVolume: 0, ambienceVolume: 0.2 });
  });
});
