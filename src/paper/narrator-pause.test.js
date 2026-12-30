import { afterEach, expect, test, vi } from 'vitest';
import { narrator } from './narrator';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function setup() {
  vi.useFakeTimers();
  vi.stubGlobal('requestAnimationFrame', fn => setTimeout(fn, 16));
  vi.stubGlobal('cancelAnimationFrame', clearTimeout);
  vi.stubGlobal('fetch', async () => new Response(new Uint8Array(8)));
  const start = vi.fn();
  const sample = vi.fn();
  const ctx = {
    currentTime: 0,
    createAnalyser: () => ({ connect() {}, getFloatTimeDomainData: sample }),
    createBufferSource: () => ({
      playbackRate: {}, connect() {}, stop() {}, disconnect() {}, start,
    }),
    decodeAudioData: async () => ({ length: 48000, duration: 1 }),
    resume: async () => {},
    suspend: async () => {},
    close: async () => {},
  };
  vi.stubGlobal('AudioContext', class { constructor() { return ctx; } });
  const caption = {};
  const finish = vi.fn();
  const player = narrator(1, caption, { setAttribute() {} }, {}, finish, vi.fn(), 'en', {});
  const pages = [[{
    offset: 0, size: 8, sec: 1, onset_s: 0.1,
    captions: [[0.1, 'first'], [0.5, 'second']],
  }]];
  const ready = player.play(0, '', '', pages);
  return { player, ready, ctx, sample, caption, start, finish };
}

test('pause stops both schedules and resumes at the next cue without replaying audio', async () => {
  const { player, ready, ctx, sample, caption, start, finish } = setup();
  await ready;
  ctx.currentTime = 0.2;
  vi.advanceTimersByTime(16);
  expect(caption.textContent).toBe('first');
  player.pause();
  const count = sample.mock.calls.length;
  expect(vi.getTimerCount()).toBe(0);
  vi.advanceTimersByTime(30000);
  expect(sample).toHaveBeenCalledTimes(count);
  expect(caption.textContent).toBe('first');
  player.resume();
  player.resume();
  expect(vi.getTimerCount()).toBe(2);
  ctx.currentTime = 0.6;
  vi.advanceTimersByTime(16);
  expect(caption.textContent).toBe('second');
  expect(start).toHaveBeenCalledTimes(1);
  ctx.currentTime = 1.1;
  vi.advanceTimersByTime(16);
  expect(finish).toHaveBeenCalledTimes(1);
  expect(vi.getTimerCount()).toBe(0);
  player.dispose();
});

test('decoding while paused stays idle and stop prevents a stale resume', async () => {
  const { player, ready, sample } = setup();
  player.pause();
  await ready;
  expect(sample).not.toHaveBeenCalled();
  expect(vi.getTimerCount()).toBe(0);
  player.resume();
  expect(sample).toHaveBeenCalledTimes(1);
  player.pause();
  player.stop();
  player.resume();
  expect(vi.getTimerCount()).toBe(0);
  player.dispose();
});

test('changing speed preserves the elapsed caption clock and the original source', async () => {
  const { player, ready, ctx, caption, start, finish } = setup();
  await ready;
  ctx.currentTime = .4;
  vi.advanceTimersByTime(16);
  player.setRate(1.25);
  ctx.currentTime = .5;
  vi.advanceTimersByTime(16);
  expect(caption.textContent).toBe('first');
  ctx.currentTime = .54;
  vi.advanceTimersByTime(16);
  expect(caption.textContent).toBe('second');
  ctx.currentTime = .93;
  vi.advanceTimersByTime(16);
  expect(finish).toHaveBeenCalledOnce();
  expect(start).toHaveBeenCalledOnce();
});

test('sleep fade follows the chosen volume and resets if cancelled', async () => {
  const { player, ready } = setup();
  await ready;
  player.stop();
  const mix = player.dispose(true);
  const ramp = vi.fn();
  mix.ctx.createGain = () => ({ gain:{setTargetAtTime:ramp}, connect(){}, disconnect(){} });
  const next = narrator(2, {}, {setAttribute(){}}, {}, vi.fn(), vi.fn(), 'ja', {}, mix);
  await next.unlock();
  next.setVolume(.6);
  next.fade(5);
  expect(ramp.mock.lastCall[0]).toBeCloseTo(.2);
  next.fade(0);
  expect(ramp.mock.lastCall[0]).toBe(.6);
  next.dispose();
});
