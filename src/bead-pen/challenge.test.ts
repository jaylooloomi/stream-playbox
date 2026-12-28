import { describe, it, expect } from 'vitest';
import { names } from './art';
import { nextChallenge, packQuiz, unpackQuiz, validBest } from './challenge';
import { PORTAL_GAMES } from '../portal/gamesCatalog';
describe('friend challenge', () => {
  it('preserves five answers and their option order across a share link', () => {
    let deck = nextChallenge();
    for (let i = 0; i < 100; i++) {
      expect(deck).toHaveLength(5);
      expect(new Set(deck.map((q) => q.answer)).size).toBe(5);
      expect(unpackQuiz(packQuiz(deck))).toEqual(deck);
      for (const q of deck) {
        expect(names[q.answer]).toBeTruthy();
        expect(q.choices).toContain(q.answer);
        expect(new Set(q.choices).size).toBe(3);
      }
      const next = nextChallenge(deck);
      const revealed = new Set(deck.map((q) => q.answer));
      for (const q of next) {
        expect(q.choices.some((id) => revealed.has(id))).toBe(false);
        revealed.add(q.answer);
      }
      expect(
        next.every((q) => !deck.some((prev) => q.answer === prev.answer)),
      ).toBe(true);
      deck = next;
    }
  });
  it('opens links made when only sixteen pictures existed', () => {
    const deck = unpackQuiz('06n0dr0kv0rz0z3')!;
    expect(deck).toHaveLength(5);
    expect(packQuiz(deck)).toBe('06n0dr0kv0rz0z3');
    const later = deck.map((q) => ({ ...q, choices: [...q.choices] }));
    const other = later[0].choices.findIndex((id) => id !== later[0].answer);
    later[0].choices[other] = names.length - 1;
    expect(packQuiz(later)).toHaveLength(16);
    expect(unpackQuiz(packQuiz(later))).toEqual(later);
  });
  it('ignores bad lengths, invalid characters, duplicate options or answers and out-of-range data', () => {
    for (const code of [
      '',
      'x',
      '!'.repeat(15),
      'z'.repeat(15),
      '000'.repeat(5),
      '00z'.repeat(5),
    ])
      expect(unpackQuiz(code)).toBeUndefined();
  });
  it('shows actual personal points in the launcher and rejects invalid stored records', () => {
    expect(PORTAL_GAMES.find((g) => g.id === 'bead-pen')).toMatchObject({
      scoreUnit: 'points',
      bestStorageKey: 'bead-pen:best',
    });
    expect(
      [null, 'abc', '-1', '1001', '1.5', '750', '1000'].map(validBest),
    ).toEqual([0, 0, 0, 0, 0, 750, 1000]);
  });
});
