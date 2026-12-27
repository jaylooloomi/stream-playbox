import { describe, expect, it } from 'vitest';
import { SeededRng } from '../engine/prng';
import { STYLES, composePhrase } from './music';

describe('ring-sort music', () => {
  it('writes singable phrases that agree with the harmony', () => {
    expect(STYLES).toHaveLength(5);
    for (const st of STYLES)
      for (const chords of [st.chordsA, st.chordsB])
        for (let seed = 1; seed <= 40; seed++) {
          const notes = composePhrase(st.plan, chords, new SeededRng(seed));
          const pc = (n: number): number => ((n % 12) + 12) % 12;
          notes.forEach((n, i) => {
            const chord = chords[Math.floor(n.step / st.stepsPerBar) % chords.length].map(pc);
            const clash = chord.some((c) => pc(n.semi - c) === 1) && !chord.includes(pc(n.semi));
            expect(clash, `${st.id} seed ${seed} note ${i}`).toBe(false);
            if (i > 0) expect(Math.abs(n.semi - notes[i - 1].semi), `${st.id} leap`).toBeLessThanOrEqual(9);
            if (i === notes.length - 1) expect(chord).toContain(pc(n.semi));
          });
          expect(notes[notes.length - 1].step).toBeLessThan(st.stepsPerBar * 8);
        }
  });
});
