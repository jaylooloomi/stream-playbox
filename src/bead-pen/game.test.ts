import { describe, it, expect } from 'vitest';
import { cell, columns, rows, names, textPages } from './art';
import {
  award,

  holdAt,
  beforeReveal,
  liveDraw,
  frameSeconds,
  dripShare,
  dripUntil,
  pickChoices,
  similar,
} from './quiz';
import { PORTAL_GAMES } from '../portal/gamesCatalog';
describe('magnetic pen', () => {
  it('maps the board corners and rejects off-board touches', () => {
    expect([cell(-15, 9), cell(15, -9), cell(16, 0), cell(0, -10)]).toEqual([
      0,
      columns * rows - 1,
      -1,
      -1,
    ]);
  });
  it('rewards early guesses with bounded scores', () => {
    expect([-1, 0, 0.5, 1, 2].map(award)).toEqual([200, 200, 150, 100, 100]);
  });
  it('keeps actual localized copy in the launcher', () => {
    const game = PORTAL_GAMES.find((g) => g.id === 'bead-pen')!;
    expect(game.copy['zh-TW'].title).toBe('磁力排珠筆');
    expect(JSON.stringify(game.copy)).not.toMatch(/\?\?|�/);
  });
});
import { encodeDrawing, decodeDrawing } from './drawing';
it('round trips a full board in stroke order and rejects malformed links', () => {
  const ids = Array.from({ length: 589 }, (_, i) => 588 - i);
  expect(decodeDrawing(encodeDrawing(ids))).toEqual(ids);
  for (const data of ['', 'b', 'zz', '00ab00', '@!', '00'.repeat(590)])
    expect(decodeDrawing(data)).toBeUndefined();
});

describe('audience mode', () => {
  it('keeps the live drawing on time at 5 fps while bounding long stalls', () => {
    let elapsed = 0;
    for (let frame = 0; frame < 20; frame++)
      elapsed += beforeReveal(elapsed, frameSeconds(0.2, true));
    expect(elapsed).toBeCloseTo(holdAt);
    expect(frameSeconds(60, true)).toBe(0.25);
    expect(frameSeconds(0.2, false)).toBe(0.1);
  });
  it('stops at the partial reveal until the host acts', () => {
    let time = 0;
    for (let i = 0; i < 1000; i++) time += beforeReveal(time, 1 / 30);
    expect(time).toBe(holdAt);
    expect(beforeReveal(time, 123)).toBe(0);
  });
  it('keeps all three live options outside the last ten reveals', () => {
    const draw = liveDraw(names.length);
    const history: number[] = [];
    for (let i = 0; i < 500; i++) {
      const { answer, choices } = draw();
      expect(new Set(choices).size).toBe(3);
      expect(choices).toContain(answer);
      expect(choices.every(id => names[id] && !history.includes(id))).toBe(true);
      history.push(answer);
      if (history.length > 10) history.shift();
    }
  });
  it('allows any of the three live choices to win with the same pool', () => {
    let total = 0;
    liveDraw(names.length, () => (total++, 0))();
    const results = [0, 0.5, 0.99].map(value => {
      let calls = 0;
      const draw = liveDraw(names.length, () => ++calls === total ? value : 0);
      return draw();
    });
    expect(results.map(q => q.answer)).toEqual(results[0].choices);
  });
  it('offers a lookalike and never repeats an option from the last question', () => {
    const draw = liveDraw(names.length);
    let shown: number[] = [];
    for (let i = 0; i < 500; i++) {
      const { choices } = draw();
      expect(choices.some(id => shown.includes(id))).toBe(false);
      shown = choices;
    }
    // Most answers need a plausible rival on screen, however the pool falls.
    let alone = 0;
    for (let i = 0; i < 4000; i++) {
      const { answer, choices } = draw();
      if (!choices.some(id => id !== answer && similar(id, answer))) alone++;
    }
    expect(alone / 4000).toBeLessThan(0.05);
    // Rainbow, umbrella and peaks share an arc. A key and a cup do not.
    for (let i = 0; i < 200; i++) {
      const arcs = pickChoices([4, 8, 9, 21, 16]).filter(id => [4, 8, 9].includes(id));
      const others = pickChoices([4, 8, 21]);
      expect(arcs.length).toBeGreaterThan(0);
      expect(new Set(others).size).toBe(3);
    }
  });
  it('keeps revealing beads during the wait without finishing the picture', () => {
    let previous = dripShare(0, 9);
    expect(previous).toBeCloseTo(0.32);
    for (let t = 0; t < 40; t += 0.25) {
      const share = dripShare(t, 9);
      expect(share).toBeGreaterThanOrEqual(previous);
      previous = share;
    }
    expect(previous).toBe(dripUntil);
  });
  it('splits dense text while keeping short words together', () => {
    expect(textPages('新年快樂')).toEqual(['新年', '快樂']);
    expect(textPages('愛貓咪')).toEqual(['愛貓', '咪']);
    expect(textPages('LOVE')).toEqual(['LOVE']);
    expect(textPages('2027')).toEqual(['2027']);
  });
});
