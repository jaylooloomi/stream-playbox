import { describe, expect, it } from 'vitest';
import { GuessRound, parseGuess } from './chat';

describe('1A2B 聊天室投票', () => {
  it('只收整句四個不重複的數字', () => {
    expect(parseGuess(' 0123 ')).toBe('0123');
    expect(parseGuess('!4567')).toBe('4567');
    expect(parseGuess('１２３４')).toBe('1234');
    for (const chat of ['1123', '123', '12345', '我猜 1234', 'LUL', '']) expect(parseGuess(chat)).toBe('');
  });
  it('一人一票、改投覆蓋、時間到才開獎', () => {
    const round = new GuessRound(10);
    expect(round.tick(99)).toBe('');
    round.cast('a', '1234');
    round.cast('b', '5678');
    round.cast('a', '5678');
    round.cast('c', '1234');
    expect(round.voters).toBe(3);
    expect(round.tally()).toEqual([{ guess: '5678', votes: 2 }, { guess: '1234', votes: 1 }]);
    expect(round.tick(9)).toBe('');
    expect(round.tick(2)).toBe('5678');
    expect(round.voters).toBe(0);
  });
});
