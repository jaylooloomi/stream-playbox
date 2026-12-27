import { expect, it } from 'vitest';
import { Rotation } from './rotation';
import { lookHash, lookRandom, readLook } from './look';

it.each([0, 1, 2, 3])('keeps all activities in theme %i without a fixed playlist', theme => {
  const draw = lookRandom(721);
  let palette = 0;
  for (const activity of ['case', 'film', 'nail'] as const) {
    const rotation = new Rotation(activity, theme);
    const history: string[] = [];
    for (let i = 0; i < 300; i++) {
      const next = rotation.choose(palette, () => draw(1));
      const style = next.paper ?? next.style;
      expect(next.pack).toBe(theme);
      expect(next.palette).not.toBe(palette);
      const key = '' + next.palette + style;
      expect(history.slice(-4)).not.toContain(key);
      history.push(key);
      rotation.remember(next);
      palette = Math.floor(draw(5));
    }
    expect(new Set(history).size).toBe(20);
  }
});

it('includes the eight-sticker layout only in modern case links', () => {
  const rotation = new Rotation('case');
  const draw = lookRandom(736);
  const seen = new Set<string>();
  let palette = 0;
  for (let i = 0; i < 500; i++) {
    const next = rotation.choose(palette, () => draw(1));
    const look = { ...next, version: 2 as const, mode: 0, seed: i };
    expect(readLook(lookHash(look))).toEqual(look);
    seen.add([next.palette, next.pack, next.style].join());
    rotation.remember(next);
    palette = next.palette;
  }
  expect(seen.size).toBe(80);
  for (const code of ['10313', '51313', '32313'])
    expect(readLook('#look=' + code + '-p')).toBeUndefined();
});

it('cycles all 80 film combinations and remembers the visible layout across links', () => {
  const rotation = new Rotation('film');
  const draw = lookRandom(4927);
  const seen = new Set<string>();
  let previous = { palette: 0, pack: 0, style: 1, paper: 3 };
  for (let i = 0; i < 1000; i++) {
    rotation.remember(previous);
    const next = rotation.choose(previous.palette, () => draw(1));
    const look = { ...next, version: 5 as const, mode: 1, seed: i };
    expect(readLook(lookHash(look))).toEqual(look);
    const paper = look.paper ?? look.style;
    expect(paper).not.toBe(previous.paper);
    seen.add([look.palette, look.pack, paper].join());
    previous = { ...look, paper };
  }
  expect(seen.size).toBe(80);
});

it('varies each activity independently when the audience switches modes', () => {
  const draw = lookRandom(4927);
  const modes = Array.from({ length: 3 }, () => ({
    rotation: new Rotation(), history: [] as string[],
  }));
  let palette = 0;
  for (let i = 0; i < 3000; i++) {
    const { rotation, history } = modes[Math.floor(draw(3))];
    const next = rotation.choose(palette, () => draw(1));
    const key = '' + next.palette + next.pack + next.style;
    expect(next.palette).not.toBe(palette);
    expect(history.slice(0, 5).some(k => k.slice(0, 2) === key.slice(0, 2))).toBe(false);
    if (history.length)
      for (let j = 0; j < 3; j++) expect(key[j]).not.toBe(history[0][j]);
    history.unshift(key);
    palette = next.palette;
    rotation.remember(next);
  }
  for (const { history } of modes) {
    expect(new Set(history).size).toBe(80);
  }
});

it('accepts replayed designs without exhausting choices', () => {
  const rotation = new Rotation();
  for (let i = 0; i < 100; i++) rotation.remember({ palette: 0, pack: 1, style: 2 });
  expect(rotation.choose(1, () => 0)).toEqual({ palette: 2, pack: 0, style: 0 });
});

it('keeps shuffling after a full cycle instead of repeating a fixed playlist', () => {
  const rotation = new Rotation();
  const draw = lookRandom(4927);
  const history: string[] = [];
  let palette = 0;
  for (let i = 0; i < 1000; i++) {
    const next = rotation.choose(palette, () => draw(1));
    const key = '' + next.palette + next.pack + next.style;
    expect(history.slice(-12)).not.toContain(key);
    history.push(key);
    palette = next.palette;
    rotation.remember(next);
  }
  const matches = history.slice(80).filter((value, i) => value === history[i]);
  expect(matches.length).toBeLessThan(200);
});

it('changes themes across activities in mixed broadcasts while honoring votes', () => {
  const draw = lookRandom(721);
  const modes = (['case', 'film', 'nail'] as const).map(activity => new Rotation(activity));
  const seen = modes.map(() => new Set<string>());
  const broadcast: number[] = [];
  let palette = 0, previous = -1, repeats = 0;
  for (let i = 0; i < 3000; i++) {
    const mode = i % modes.length;
    const next = modes[mode].choose(palette, () => draw(1), broadcast);
    broadcast.push(next.pack);
    if (broadcast.length > 12) broadcast.shift();
    if (next.pack === previous) repeats++;
    previous = next.pack;
    palette = next.palette;
    seen[mode].add([palette, previous, next.paper ?? next.style].join());
    modes[mode].remember(next);
  }
  expect(repeats).toBe(0);
  expect(seen.map(set => set.size)).toEqual([80, 80, 80]);
  for (const mode of modes) {
    mode.setTheme(previous);
    expect(mode.choose(palette, () => draw(1), [previous]).pack).toBe(previous);
  }
});

it('breaks short repeating theme sequences only among equally fresh options', () => {
  const rotation = new Rotation('case');
  for (const history of [[0, 1, 0], [0, 1, 2, 3, 0, 1, 2]]) {
    const packs = new Set(Array.from({length: 100}, (_, i) =>
      rotation.choose(1, () => i / 100, history).pack));
    expect([...packs]).toEqual(history.length === 3 ? [2, 3] : [0, 1]);
    rotation.setTheme(history[1]);
    expect(rotation.choose(1, () => 0, history).pack).toBe(history[1]);
    rotation.setTheme();
  }
});
