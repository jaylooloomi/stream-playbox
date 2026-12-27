import { afterEach, expect, it, vi } from 'vitest';
import { download } from './net';

afterEach(() => {
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

it('works in browsers without AbortSignal.timeout', async () => {
  const timeout = AbortSignal.timeout;
  // @ts-expect-error 模擬 iOS 15
  delete AbortSignal.timeout;
  vi.stubGlobal('fetch', async () => new Response('ok'));
  expect(await (await download('/x', 1000)).text()).toBe('ok');
  AbortSignal.timeout = timeout;
});

it('gives up on a download that never answers', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('fetch', (_: string, o: RequestInit) => new Promise((_ok, no) => o.signal!.addEventListener('abort', () => no(new Error('aborted')))));
  const p = expect(download('/x', 1000)).rejects.toThrow('aborted');
  await vi.advanceTimersByTimeAsync(1001);
  await p;
});

it('keeps the status of a failed download', async () => {
  vi.stubGlobal('fetch', async () => new Response('no', { status: 404 }));
  expect((await download('/x', 1000)).status).toBe(404);
});
