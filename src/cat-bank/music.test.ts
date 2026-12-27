import { existsSync, statSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { ambientSeconds, loopSeconds, noteToHz, SCORES } from '../../tools/cat-bank-music/compose';
import { LOOP_SECONDS, MUSIC_STYLES, parseMusic } from './music';

describe.each(MUSIC_STYLES)('music: %s', (style) => {
  it('is 24 complete bars of valid notes', () => {
    const { chords, melody } = SCORES[style];
    expect(chords).toHaveLength(24);
    expect(melody).toHaveLength(24);
    for (const bar of melody) {
      const notes = bar.split(' ');
      expect(notes).toHaveLength(8);
      notes.filter((n) => n !== '.').forEach((n) => expect(noteToHz(n)).toBeGreaterThan(100));
    }
  });

  it('player loop points match what the generator renders', () => {
    expect(LOOP_SECONDS[style][0]).toBeCloseTo(loopSeconds(style), 6);
    expect(LOOP_SECONDS[style][1]).toBeCloseTo(ambientSeconds(style), 6);
  });

  it('ships both audio files, small enough for mobile', () => {
    for (const f of [style, `${style}-amb`]) {
      const p = `public/audio/cat-bank/${f}.mp3`;
      expect(existsSync(p)).toBe(true);
      expect(statSync(p).size).toBeLessThan(1_450_000);
    }
  });
});

it('rejects unknown music names from the URL', () => {
  expect(parseMusic('bossa')).toBe('bossa');
  expect(parseMusic('off')).toBe('off');
  expect(parseMusic('../x')).toBeNull();
});
