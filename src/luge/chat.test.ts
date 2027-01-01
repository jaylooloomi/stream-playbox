import { describe, expect, it } from 'vitest';
import { TeamVotes, parseTeam } from './chat';
import { Prediction } from './prediction';

describe('潮風滑車聊天室押隊', () => {
  it('認隊色與車手名稱', () => {
    expect([parseTeam('紅'), parseTeam('!藍'), parseTeam(' Yellow ')]).toEqual([0, 1, 2]);
    // 畫面上日文、韓文提示叫觀眾喊的字
    expect(['赤', '青', '黄', '레드', '블루', '옐로'].map((w) => parseTeam(w))).toEqual([0, 1, 2, 0, 1, 2]);
    expect(parseTeam('阿福', ['紅隊', '阿福', '黃隊'])).toBe(1);
    for (const chat of ['紅色好看', '4', '', '!']) expect(parseTeam(chat, ['紅隊', '藍隊', '黃隊'])).toBe(-1);
  });
  it('一人一票，平手不算', () => {
    const votes = new TeamVotes();
    expect(votes.favourite()).toBe(-1);
    votes.cast('a', 0);
    votes.cast('b', 1);
    expect(votes.favourite()).toBe(-1);
    votes.cast('a', 1);
    expect(votes.counts()).toEqual([0, 2, 0]);
    expect(votes.favourite()).toBe(1);
  });
  it('接聊天室時押隊時間可以拉長', () => {
    const p = new Prediction();
    p.seconds = 15;
    expect(p.open(12)).toBe(true);
    expect(p.open(15)).toBe(false);
  });
});
