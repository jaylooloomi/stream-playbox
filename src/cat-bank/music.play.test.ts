import { afterEach, expect, it, vi } from 'vitest';
import { MusicPlayer } from './music';

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('choosing no music stops the old song even after the next one failed to load', async () => {
  vi.useFakeTimers();
  vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  const param = (): object => ({ value: 1, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {}, cancelScheduledValues() {} });
  const live = new Set<object>();
  const node = (): Record<string, unknown> => {
    const n: Record<string, unknown> = { gain: param(), playbackRate: param(), connect: () => n, start: () => live.add(n), stop: () => live.delete(n) };
    return n;
  };
  const ctx = { currentTime: 0, createGain: node, createBufferSource: node, decodeAudioData: async () => ({}) };
  let online = true;
  const get = vi.fn(async () => {
    if (!online) throw new Error('offline');
    return { ok: true, arrayBuffer: async () => new ArrayBuffer(0) };
  });
  vi.stubGlobal('fetch', get);
  const player = new MusicPlayer(ctx as unknown as AudioContext, node() as unknown as AudioNode);
  player.play('sneaky');
  await vi.advanceTimersByTimeAsync(10);
  expect(live.size).toBe(2);
  online = false;
  player.play('lofi' as never);
  await vi.advanceTimersByTimeAsync(10);
  // 載入失敗時舊的繼續播
  expect(live.size).toBe(2);
  player.play('off');
  expect(live.size).toBe(0);
  online = true;
  const calls = get.mock.calls.length;
  await vi.advanceTimersByTimeAsync(60000);
  expect(live.size).toBe(0);
  expect(get.mock.calls.length).toBe(calls);
});
