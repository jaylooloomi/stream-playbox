import { describe, expect, it, vi } from 'vitest';
import { createHash } from 'node:crypto';
import { audioPaths, languages, plan, save, savedLanguages, prune } from './offline-store';

const base = 'https://example.test/shelf/';
const routes = ['games/paper-one/', 'games/paper-two/'];
const shared = ['paper/art/2.webp', 'assets/reader.a.js'];
const paths = ['', ...routes, ...shared, ...audioPaths(1, languages), ...audioPaths(2, languages)];
function manifest(changes = {}) {
  const files = Object.fromEntries(paths.map(path => {
    const data = changes[path] || base + path;
    return [path, [createHash('sha256').update(data).digest('hex'), data.length]];
  }));
  return { routes, shared, files };
}

function memory() {
  const data = new Map();
  return {
    keys: async () => [...data.keys()].map(url => new Request(url)),
    match: async key => data.get(key.url || key)?.clone(),
    put: async (key, value) => data.set(key, value),
    delete: async key => data.delete(key.url || key),
  };
}

function run(bookIds = [1], langs = languages) {
  return {
    base, index: memory(), cache: memory(), manifest: manifest(), books: bookIds, langs,
    work: { controller: new AbortController(), bytes: 0, transferred: 0, render: vi.fn() },
  };
}

describe('offline editions', () => {
  it('matches the original v1 list and the published language subset', () => {
    const files = plan(base, manifest(), 1, ['en','ja']);
    expect(savedLanguages(files.map(f => f.url), 1)).toEqual(['en','ja']);
    expect(savedLanguages(files.map(f => f.key), 1)).toEqual(['en','ja']);
    expect(savedLanguages(files.map(f => f.key), 2)).toEqual([]);
  });
  it('keeps the previous copy on corrupt downloads, then fetches only the changed file', async () => {
    const options = run();
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async url => new Response(url));
    try {
      await save(options);
      const address = base + routes[0];
      const before = await (await options.index.match(address)).text();
      const changed = 'paper/night/zh/1.bin';
      options.manifest = manifest({ [changed]: 'next' });
      fetch.mockClear().mockResolvedValueOnce(new Response('bad!'));
      await expect(save(options)).rejects.toThrow('Invalid offline file');
      expect(await (await options.index.match(address)).text()).toBe(before);
      expect(fetch).toHaveBeenCalledTimes(1);
      fetch.mockClear().mockResolvedValueOnce(new Response('next'));
      await save(options);
      expect(fetch).toHaveBeenCalledTimes(1);
      expect(fetch.mock.calls[0][0]).toBe(base + changed);
      expect(await (await options.index.match(address)).text()).not.toBe(before);
    } finally { fetch.mockRestore(); }
  });
  it('repairs missing or corrupt files and preserves shared assets after removal', async () => {
    const options = run([1, 2], ['zh']);
    const fetch = vi.spyOn(globalThis, 'fetch').mockImplementation(async url => new Response(url));
    try {
      await save(options);
      const items = plan(base, options.manifest, 2, ['zh']);
      await options.cache.delete(items[2].key);
      await options.cache.put(items[3].key, new Response('corrupt'));
      fetch.mockClear();
      await save(options);
      expect(fetch).toHaveBeenCalledTimes(2);
      await options.index.delete(base + routes[0]);
      await prune(base, options.index, options.cache);
      expect((await options.cache.keys()).map(k=>k.url).sort()).toEqual(items.map(f=>f.key).sort());
    } finally { fetch.mockRestore(); }
  });
});
