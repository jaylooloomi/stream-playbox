import { describe, expect, it } from 'vitest';
import { ChoiceVotes, parseChoice } from './chat';

describe('直播猜圖聊天室作答', () => {
  it('只收 1、2、3', () => {
    expect([parseChoice('1'), parseChoice(' !2 '), parseChoice('３')]).toEqual([0, 1, 2]);
    for (const chat of ['0', '4', '12', '選 1', '']) expect(parseChoice(chat)).toBe(-1);
  });
  it('一人一票，改票覆蓋', () => {
    const votes = new ChoiceVotes();
    votes.cast('a', 0);
    votes.cast('b', 2);
    votes.cast('a', 2);
    expect(votes.counts()).toEqual([0, 0, 2]);
    votes.clear();
    expect(votes.counts()).toEqual([0, 0, 0]);
  });
});
