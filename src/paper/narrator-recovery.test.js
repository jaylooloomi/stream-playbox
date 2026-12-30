import { afterEach, expect, test, vi } from 'vitest';
import { narrator } from './narrator';

afterEach(() => vi.unstubAllGlobals());

function setup() {
  vi.stubGlobal('requestAnimationFrame', () => 1);
  vi.stubGlobal('cancelAnimationFrame', () => {});
  const fetch = vi.fn(async () => new Response(null, { status: 503 }));
  vi.stubGlobal('fetch', fetch);
  const ctx = {
    currentTime: 0,
    createAnalyser: () => ({ connect() {}, getFloatTimeDomainData() {} }),
    createBufferSource: () => ({
      playbackRate: {}, connect() {}, stop() {}, disconnect() {}, start() {},
    }),
    createBuffer: () => ({ duration: 1 }),
    decodeAudioData: async () => ({ length: 48000, duration: 1 }),
    resume: async () => {},
    close: async () => {},
  };
  vi.stubGlobal('AudioContext', class { constructor() { return ctx; } });
  const caption = {};
  const status = {};
  const player = narrator(1, caption, { setAttribute() {} }, status, vi.fn(), vi.fn(), 'en', { silent: 'offline' });
  return { fetch, player, status, caption };
}

test('a missing short manifest does not trigger a new request per page', async () => {
  const { fetch, player, caption } = setup();
  await player.play(0, 'first');
  expect(caption.textContent).toBe('first');
  await player.play(1, 'second');
  expect(caption.textContent).toBe('second');
  expect(fetch).toHaveBeenCalledTimes(2); // manifest and bundle, once each
  player.stop();
  player.dispose();
});

test('explicit replay recovers the first line and retains the healthy bundle', async () => {
  const { fetch, player, status } = setup();
  const line = { onset_s: 0, sec: 1, size: 4, offset: 0, captions: [] };
  const pages = [[line], [line]];
  await player.play(0, '', '', pages);
  await player.play(1, '', '', pages);
  expect(status.textContent).toBe('offline');
  expect(fetch).toHaveBeenCalledTimes(1);
  fetch.mockImplementation(async () => new Response(new Uint8Array(4)));
  player.restart();
  await player.play(0, '', 'online', pages);
  expect(status.textContent).toBe('online');
  player.restart();
  await player.play(1, '', 'online', pages);
  expect(fetch).toHaveBeenCalledTimes(2);
  player.stop();
  player.dispose();
});
