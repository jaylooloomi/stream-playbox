import { rngFor } from './levels';
import { describe, expect, it } from 'vitest';
import { BUBBLE_COUNT, LevelGenerator, countPresses, signature } from './levels';
import { dailyKey, dailySeed, duelUrl, parseDuel } from './challenge';
import { BOTS, playRun } from './playtest';
import { BEDS } from './ambience';
import { HOUSE_STYLE, STYLES, composeLead } from './music';
import { streak, week } from './progress';
import { Tester } from './tester';
import { designLook, freshSeed, lookKey } from './houses';
import { designShell, hueDistance, hueOf, ledFor, trapLedFor } from './shells';
import { BubbleSimulation, SimEvent } from './simulation';

const STEP = 1000 / 60;

function runUntil(sim: BubbleSimulation, stop: () => boolean, maxSteps = 100_000): SimEvent[] {
  const log: SimEvent[] = [];
  for (let i = 0; i < maxSteps && !stop(); i++) {
    sim.update(STEP);
    log.push(...sim.drain());
  }
  expect(stop()).toBe(true);
  return log;
}

describe('bubble-rush level generator', () => {
  it('is reproducible per seed and different across seeds', () => {
    const roll = (seed: number) => {
      const g = new LevelGenerator(seed);
      return Array.from({ length: 30 }, (_, i) => signature(g.next(i + 1)));
    };
    expect(roll(42)).toEqual(roll(42));
    expect(roll(42)).not.toEqual(roll(43));
  });

  it('never repeats the previous level and always stays solvable over 1000 levels', () => {
    const g = new LevelGenerator(7);
    const kinds = new Set<string>();
    let prev = g.next(1);
    for (let lv = 2; lv <= 1000; lv++) {
      const s = g.next(lv);
      expect(signature(s)).not.toBe(signature(prev));
      expect(s.kind).not.toBe(prev.kind);
      for (const w of s.waves) {
        expect(w.need).toHaveLength(BUBBLE_COUNT);
        expect(w.need.some((n) => n > 0)).toBe(true);
        w.trap.forEach((t, i) => expect(t && w.need[i] > 0).toBe(false));
      }
      expect(s.timeMs / countPresses(s)).toBeGreaterThan(95);
      kinds.add(s.kind);
      prev = s;
    }
    expect(kinds.size).toBe(9);
  });
});

describe('bubble-rush shells', () => {
  it('never repeats shape or palette back to back', () => {
    for (let seed = 1; seed < 20; seed++) {
      for (let i = 1; i < 60; i++) {
        const a = designShell(seed, i - 1);
        const b = designShell(seed, i);
        expect(a.shape).not.toBe(b.shape);
        expect(a.body).not.toBe(b.body);
        expect(a.mood).not.toBe(b.mood);
      }
    }
  });

  it('keeps LED, silicone and trap colours clearly apart', () => {
    for (let i = 0; i < 40; i++) {
      const s = designShell(3, i);
      for (const roll of [0, 0.3, 0.6, 0.999]) {
        const led = ledFor(s.silicone, roll, false);
        expect(hueDistance(led.hue, hueOf(s.silicone))).toBeGreaterThanOrEqual(50);
        expect(hueDistance(led.hue, trapLedFor(led).hue)).toBeGreaterThanOrEqual(45);
      }
    }
  });
});

describe('bubble-rush houses', () => {
  it('gives every entry a new house, machine shape and machine colour', () => {
    let n = 1;
    let last = '';
    const houses = new Set<string>();
    for (let i = 0; i < 300; i++) {
      const key = lookKey(freshSeed(() => n++, last));
      key.split('|').forEach((part, k) => expect(part).not.toBe(last.split('|')[k]));
      houses.add(key.split('|')[0]);
      last = key;
    }
    expect(houses.size).toBe(8);
  });

  it('moves house every nine levels and includes multi-coloured machines', () => {
    const looks = Array.from({ length: 60 }, (_, i) => designLook(4, i));
    for (let i = 3; i < 60; i++) {
      if (i % 3 === 0) expect(looks[i].house.id).not.toBe(looks[i - 1].house.id);
      else expect(looks[i].house).toEqual(looks[i - 1].house);
    }
    const multi = looks.filter((l) => l.shell.multi);
    expect(multi.length).toBe(30);
    expect(multi.some((l) => new Set(l.shell.bubbles).size === 10)).toBe(true);
  });
});

describe('bubble-rush simulation', () => {
  it('auto mode loops through 300 levels without ever failing', () => {
    const sim = new BubbleSimulation();
    sim.start('auto', 99);
    const log = runUntil(sim, () => sim.level > 300, 2_000_000);
    expect(log.some((e) => e.type === 'timeout' || e.type === 'miss' || e.type === 'trap')).toBe(false);
  });

  it('challenge ends after three timeouts and can restart cleanly', () => {
    const sim = new BubbleSimulation();
    sim.start('challenge', 1);
    const log = runUntil(sim, () => sim.phase === 'over');
    expect(log.filter((e) => e.type === 'timeout')).toHaveLength(3);
    sim.start('challenge', 2);
    expect(sim).toMatchObject({ level: 1, lives: 3, score: 0, phase: 'intro' });
  });

  it('zen mode never times out', () => {
    const sim = new BubbleSimulation();
    sim.start('zen', 1);
    for (let i = 0; i < 60 * 120; i++) sim.update(STEP);
    expect(sim.phase).toBe('play');
  });

  it('wrong presses break the combo and cost time; right ones score', () => {
    const sim = new BubbleSimulation();
    sim.start('challenge', 3);
    runUntil(sim, () => sim.phase === 'play');
    const good = sim.need.findIndex((n) => n > 0);
    const bad = sim.need.findIndex((n) => n === 0);
    sim.press(good);
    expect(sim).toMatchObject({ combo: 1, score: 10 });
    const before = sim.timeLeft;
    sim.press(bad);
    expect(sim.combo).toBe(0);
    expect(sim.timeLeft).toBe(before - 400);
  });

  it('hides lights while answering a memory level and reveals them after a mistake', () => {
    const sim = new BubbleSimulation();
    sim.start('auto', 11);
    runUntil(sim, () => sim.spec.kind === 'memory' && sim.phase === 'show', 200_000);
    const target = sim.need.findIndex((n) => n > 0);
    expect(sim.isLit(target)).toBe(true);
    runUntil(sim, () => sim.phase === 'play');
    expect(sim.isLit(target)).toBe(false);
    sim.press(sim.need.findIndex((n) => n === 0));
    expect(sim.isLit(target)).toBe(true);
  });
});

describe('bubble-rush balance (simulated players)', () => {
  // 目標：新手一分鐘左右就有完整一局，高手也會在幾分鐘內被逼到極限
  const median = (bot: (typeof BOTS)[number]) => {
    const secs = Array.from({ length: 60 }, (_, i) => playRun(i + 1, bot).seconds).sort((a, b) => a - b);
    return secs[30];
  };
  it('keeps every skill level inside a stream-friendly run length', () => {
    const [novice, average, expert] = BOTS.map(median);
    expect(novice).toBeGreaterThan(45);
    expect(novice).toBeLessThan(average);
    expect(average).toBeLessThan(expert);
    expect(expert).toBeLessThan(240);
  });
  it('rewards last-moment clears', () => {
    const sim = new BubbleSimulation();
    sim.start('challenge', 5);
    runUntil(sim, () => sim.phase === 'play');
    sim.timeLeft = sim.spec.timeMs * 0.05;
    sim.need.forEach((n, i) => n && sim.press(i));
    expect(sim.drain().find((e) => e.type === 'clear')).toMatchObject({ clutch: true });
  });
});

describe('bubble-rush shared challenges', () => {
  it('uses the Taiwan date and one seed per day', () => {
    expect(dailyKey(new Date('2026-12-26T16:30:00Z'))).toBe('2026-12-27');
    expect(dailySeed('2026-12-27')).toBe(dailySeed('2026-12-27'));
    expect(dailySeed('2026-12-27')).not.toBe(dailySeed('2026-12-28'));
  });
  it('round-trips a duel link and ignores broken ones', () => {
    const url = duelUrl('https://example.com/games/bubble-rush/?debug=1#x', { seed: 4294967295, level: 17 });
    expect(parseDuel(new URL(url).search)).toEqual({ seed: 4294967295, level: 17 });
    for (const bad of ['', '?duel=5', '?duel=abc&beat=3', '?duel=0&beat=3', '?duel=5&beat=1.5', '?duel=5&beat=99999']) expect(parseDuel(bad)).toBeNull();
  });
});

describe('bubble-rush human playtest log', () => {
  it('records first press, misses and how fast the player retries', () => {
    const t = new Tester();
    t.begin(1000);
    t.pop(3500);
    t.pop(9000);
    t.miss('trap');
    t.end(61000, { level: 7, score: 900, clutches: 1, lostTo: 'trap' });
    t.begin(64000);
    t.end(70000, { level: 1, score: 0, clutches: 0, lostTo: 'classic' });
    expect(t.runs[0]).toMatchObject({ firstPop: 2.5, seconds: 60, misses: { trap: 1 }, retryAfter: null, lostTo: 'trap' });
    expect(t.runs[1]).toMatchObject({ firstPop: null, retryAfter: 3, quit: false });
    t.begin(71000);
    t.end(75000, { level: 2, score: 50, clutches: 0, lostTo: null }, true);
    t.end(76000, { level: 2, score: 50, clutches: 0, lostTo: null }, true);
    expect(t.runs).toHaveLength(3);
    expect(t.runs[2]).toMatchObject({ quit: true, seconds: 4 });
    // 玩到一半就交報告：那局要出現在報告裡，但不能讓記錄提早結束
    t.begin(80000);
    const text = t.report({ fps: '', screen: '', touch: true }, 83000, { level: 4, score: 70, clutches: 0, lostTo: null });
    expect(JSON.parse(text.split('\n')[1]).runs[3]).toMatchObject({ level: 4, quit: true, seconds: 3, retryAfter: 5 });
    expect(t.runs).toHaveLength(3);
  });
});

describe('bubble-rush music', () => {
  it('has five well-formed styles, all used, and a bed for every house', () => {
    expect(STYLES).toHaveLength(5);
    expect(new Set(Object.values(HOUSE_STYLE)).size).toBe(5);
    expect(Object.keys(BEDS).sort()).toEqual(Object.keys(HOUSE_STYLE).sort());
    for (const st of STYLES) {
      const lines = [...Object.values(st.drums), ...Object.values(st.hotDrums), st.bass.line, st.comp.line, ...st.lead.rhythms];
      for (const l of lines) expect(l, st.id).toHaveLength(16);
      for (const p of st.progressions) expect(p).toHaveLength(4);
    }
  });
  it('writes melodies that stay in range and land on the chord', () => {
    for (const st of STYLES) for (let seed = 1; seed <= 60; seed++) {
      const prog = st.progressions[seed % st.progressions.length];
      const lead = composeLead(st, prog, rngFor(seed, 9, 0));
      for (let bar = 0; bar < 8; bar++) {
        const notes = lead.filter((n) => Math.floor(n.step / 16) === bar);
        const pc = (x: number) => ((x % 12) + 12) % 12;
        expect(prog[bar % 4].map(pc)).toContain(pc(notes[notes.length - 1].semi));
        for (const n of notes) { expect(n.semi).toBeLessThanOrEqual(12); expect(n.semi).toBeGreaterThanOrEqual(-8); }
      }
    }
  });
});

describe('bubble-rush fairness', () => {
  it('gives everyone the same later levels no matter how often they failed', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const clean = new LevelGenerator(seed);
      const messy = new LevelGenerator(seed);
      for (let l = 1; l <= 25; l++) {
        const a = signature(clean.next(l));
        expect(signature(messy.next(l))).toBe(a);
        if (l % 3 === 0) { messy.next(l, 1); messy.next(l, 2); }
      }
    }
  });
  it('does not pay more for stalling than for speed', () => {
    const play = (wait: number) => {
      const sim = new BubbleSimulation();
      sim.start('challenge', 5);
      sim.combo = 20;
      runUntil(sim, () => sim.phase === 'play');
      sim.timeLeft = sim.spec.timeMs * wait;
      sim.need.forEach((n, i) => n && sim.press(i));
      return sim.score;
    };
    expect(play(0.9)).toBeGreaterThan(play(0.1));
  });
  it('forgives a bounced finger but not a real mistake', () => {
    const sim = new BubbleSimulation();
    sim.start('challenge', 5);
    runUntil(sim, () => sim.phase === 'play');
    const i = sim.need.findIndex((n) => n > 0);
    sim.press(i);
    sim.press(i);
    expect(sim.combo).toBe(1);
    sim.update(200);
    sim.press(i);
    expect(sim.combo).toBe(0);
  });
  it('introduces fresh rules after the first boss and varies bosses', () => {
    const g = new LevelGenerator(3);
    expect(g.next(11).kind).toBe('mix');
    expect(g.next(16).kind).toBe('blink');
    expect([10, 20, 30, 40].map((l) => g.next(l).variant)).toEqual([0, 1, 2, 3]);
  });
});

describe('bubble-rush daily streak', () => {
  const days = (...d: string[]) => (day: string) => (d.includes(day) ? 5 : 0);
  it('survives until the end of today but breaks after a missed day', () => {
    expect(streak('2027-01-01', days('2026-12-30', '2026-12-31'))).toBe(2);
    expect(streak('2027-01-01', days('2026-12-31', '2027-01-01'))).toBe(2);
    expect(streak('2027-01-01', days('2026-12-30'))).toBe(0);
    expect(week('2027-01-01', days('2026-12-31')).map((d) => d.level)).toEqual([0, 0, 0, 0, 0, 5, 0]);
  });
});

describe('bubble-rush greedy bubble', () => {
  const find = (want: (sim: BubbleSimulation) => boolean) => {
    for (let seed = 1; seed < 400; seed++) {
      const sim = new BubbleSimulation();
      sim.start('zen', seed);
      sim.level = 7;
      for (let l = 0; l < 12; l++) {
        runUntil(sim, () => sim.phase === 'play');
        if (sim.greedAt >= 0 && want(sim)) return sim;
        for (let k = 0; k < 40 && sim.phase === 'play'; k++) sim.press(sim.need.findIndex((n) => n > 0));
        runUntil(sim, () => sim.phase === 'intro' || sim.phase === 'play');
      }
    }
    throw new Error('找不到貪心泡泡');
  };
  it('is optional, pays more the longer it is held, and never costs combo', () => {
    const sim = find(() => true);
    expect(sim.need[sim.greedAt]).toBe(0);
    expect(sim.trap[sim.greedAt]).toBe(false);
    sim.drain();
    const at = sim.greedAt, v = sim.greedValue, combo = sim.combo;
    sim.press(at);
    expect(sim.drain()).toContainEqual(expect.objectContaining({ type: 'greed', index: at, value: v }));
    sim.press(at); // 手指彈跳不罰
    expect(sim.combo).toBe(combo);
  });
  it('vanishes when the wave ends and can blow up in your face', () => {
    const sim = find(() => true);
    for (let k = 0; k < 40 && sim.phase === 'play'; k++) sim.press(sim.need.findIndex((n) => n > 0));
    expect(sim.greedAt).toBe(-1);
    const bust = find((s) => {
      s.drain();
      for (let t = 0; t < 4000 && s.greedAt >= 0 && s.greedValue < 5; t += 16) s.update(16);
      return s.greedAt < 0;
    });
    expect(bust).toBeDefined();
  });
  it('forgives a double tap and saves up hearts for the main goal', () => {
    let best = 0;
    for (let seed = 1; seed < 60 && !best; seed++) {
      const sim = new BubbleSimulation();
      sim.start('challenge', seed);
      sim.lives = 2;
      sim.pot = 6;
      for (let l = 0; l < 25 && sim.lives === 2 && sim.phase !== 'over'; l++) {
        if (sim.spec.kind === 'boss') break;
        const lv = sim.level;
        runUntil(sim, () => sim.phase === 'play');
        for (let k = 0; k < 60 && sim.level === lv && sim.phase !== 'clear'; k++) {
          if (sim.greedAt >= 0) sim.press(sim.greedAt);
          if (sim.phase === 'play') sim.press(sim.need.findIndex((n) => n > 0));
          else sim.update(16);
        }
        runUntil(sim, () => sim.level > lv || sim.phase === 'over');
      }
      if (sim.lives === 3) best = seed;
    }
    expect(best).toBeGreaterThan(0);
  });
  it('does not repeat the same burst on a replayed daily', () => {
    const burstAt = (luck: number) => {
      const sim = new BubbleSimulation();
      sim.start('zen', 7, luck);
      const seen: number[] = [];
      for (let l = 0; l < 25; l++) {
        const lv = sim.level;
        runUntil(sim, () => sim.phase === 'play');
        for (let t = 0; t < 2500; t += 16) sim.update(16);
        seen.push(sim.drain().filter((e) => e.type === 'burst').length * 10 + sim.greedValue);
        for (let k = 0; k < 90 && sim.level === lv; k++) {
          if (sim.phase === 'play') sim.press(sim.need.findIndex((n) => n > 0));
          sim.update(160);
        }
      }
      return seen.join();
    };
    expect(burstAt(1)).not.toBe(burstAt(2));
  });
});
