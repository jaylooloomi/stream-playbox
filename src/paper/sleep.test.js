import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { sleepClock } from './sleep';

const render = vi.fn();
const expire = vi.fn();
beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal('document', { hidden: false });
  const data = new Map();
  vi.stubGlobal('sessionStorage', {
    getItem: key => data.get(key) ?? null,
    setItem: (key, value) => data.set(key, value),
    removeItem: key => data.delete(key),
  });
});
afterEach(() => {
  sleepClock(render, expire).set(0);
  vi.clearAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it.each([10, 20, 30])('stops once after %i minutes, even across readers', minutes => {
  const first = sleepClock(render, expire);
  first.set(minutes);
  expect(render).toHaveBeenLastCalledWith(minutes * 60);
  vi.advanceTimersByTime(123456);
  first.clear();
  const second = sleepClock(render, expire);
  second.restore();
  expect(render).toHaveBeenLastCalledWith(minutes * 60 - 123);
  vi.advanceTimersByTime(minutes * 60000 - 123457);
  expect(expire).not.toHaveBeenCalled();
  vi.advanceTimersByTime(1);
  expect(expire).toHaveBeenCalledOnce();
  second.tick();
  second.restore();
  expect(expire).toHaveBeenCalledOnce();
  expect(render).toHaveBeenLastCalledWith(0);
});

it('replaces an active deadline and allows cancellation', () => {
  const clock = sleepClock(render, expire);
  clock.set(10);
  clock.set(20);
  vi.advanceTimersByTime(600000);
  expect(render).toHaveBeenLastCalledWith(600);
  clock.set(0);
  clock.restore();
  vi.advanceTimersByTime(1800000);
  expect(expire).not.toHaveBeenCalled();
  expect(render).toHaveBeenLastCalledWith(0);
});

it('uses elapsed time when the device sleeps with storage blocked', () => {
  vi.stubGlobal('sessionStorage', undefined);
  document.hidden = true;
  const clock = sleepClock(render, expire);
  clock.set(10);
  vi.advanceTimersByTime(300000);
  expect(render).toHaveBeenCalledOnce();
  vi.setSystemTime(Date.now() + 300000);
  document.hidden = false;
  clock.tick();
  expect(expire).toHaveBeenCalledOnce();
  expect(vi.getTimerCount()).toBe(0);
});

it('retains the deadline during a language change when storage is full', () => {
  sessionStorage.setItem = () => { throw new Error('quota exceeded'); };
  const clock = sleepClock(render, expire);
  clock.set(10);
  clock.clear();
  vi.advanceTimersByTime(4000);
  sleepClock(render, expire).restore();
  expect(render).toHaveBeenLastCalledWith(596);
});

it('blocks autoplay when a timer expires before the queued timer callback', () => {
  const clock = sleepClock(render, expire);
  clock.set(10);
  expect(clock.allowPlayback()).toBe(true);
  vi.setSystemTime(Date.now()+600002);
  expect(clock.allowPlayback()).toBe(false);
  expect(expire).toHaveBeenCalledOnce();
  expect(clock.allowPlayback()).toBe(true);
});
