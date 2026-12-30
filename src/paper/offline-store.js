export const languages = ['zh', 'en', 'ja', 'ko'];
export const library = 'paper-library-v1';

export function audioPaths(book, langs) {
  return langs.flatMap(lang => {
    const short = 'paper/voice/' + (lang === 'zh' ? '' : lang + '/');
    return [
      short + book + '.bin', short + book + '.json',
      'paper/night/' + lang + '/' + book + '.bin',
      'paper/night/voyage/' + lang + '.bin',
      'paper/leads/' + lang + '/0.bin',
      'paper/leads/' + lang + '/' + book + '.bin',
    ];
  });
}

export function savedLanguages(list, book) {
  return languages.filter(lang => list.some(url =>
    url.split('?')[0].endsWith('/paper/night/' + lang + '/' + book + '.bin')));
}

// Immutable Vite chunks already have content hashes in their names. HTML,
// images and voice packs need revision keys so old and new can coexist.
export function plan(base, manifest, book, langs) {
  const route = manifest.routes[book - 1];
  if (!/^games\/paper-[\w-]+\/$/.test(route)) throw Error('Unknown story');
  return ['', route, ...manifest.shared, ...audioPaths(book, langs)].map(path => {
    const [hash, size] = manifest.files[path];
    const url = new URL(path, base).href;
    if (!url.startsWith(base) || !/^[0-9a-f]{64}$/.test(hash)) throw Error('Invalid manifest');
    return { url, size, hash, key: path.startsWith('assets/') ? url : url + '?paperRev=' + hash };
  });
}

export async function check(response, file) {
  if (!response?.ok) return null;
  const data = await response.arrayBuffer();
  if (file.size !== undefined && data.byteLength !== file.size) return null;
  const digest = await crypto.subtle.digest('SHA-256', data);
  const hex = Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, '0')).join('');
  if (hex !== file.hash) return null;
  return new Response(data, { headers: { 'Content-Type': response.headers.get('Content-Type') || 'application/octet-stream' } });
}

export async function readList(index, url) {
  const data = await index.match(url);
  return data ? data.json() : [];
}

// Only reclaim files no saved edition refers to, including legacy lists.
export async function prune(base, index, cache) {
  const keep = new Set();
  for (const key of await index.keys()) {
    if (key.url.startsWith(base)) {
      for (const url of await readList(index, key.url)) keep.add(url);
    }
  }
  await Promise.all((await cache.keys()).filter(key => !keep.has(key.url)).map(key => cache.delete(key)));
}

export async function fetchManifest(base, signal) {
  const result = await fetch(base + 'paper-revisions.json', { cache: 'reload', signal });
  if (!result.ok) throw Error('Manifest unavailable');
  const data = await result.json();
  if (data.routes.length !== 20) throw Error('Incomplete catalog');
  return data;
}

// Each batch is bounded for mobile. Resume reuses previously verified
// whole files, even if the page was closed during a transfer.
export async function save({ base, index, cache, manifest, books, langs, work }) {
  const entries = books.map(book => plan(base, manifest, book, langs));
  const unique = new Map(entries.flat().map(file => [file.key, file]));
  const files = [...unique.values()];
  const present = new Set((await cache.keys()).map(key => key.url));
  const signal = work.controller.signal;
  work.total = files.reduce((n, file) => n + file.size, 0);
  async function copy(file) {
    const cached = present.has(file.key) && await check(await cache.match(file.key), file);
    if (!cached) {
      // Upgrade v1 without re-downloading unchanged audio.
      const legacy = file.url !== file.key && present.has(file.url)
        && await check(await cache.match(file.url), file);
      const fresh = legacy || await check(await fetch(file.url, { cache: 'reload', signal }), file);
      if (!fresh) throw Error('Invalid offline file: ' + file.url);
      signal.throwIfAborted();
      await cache.put(file.key, fresh);
      if (!legacy) work.transferred += file.size;
    }
    work.bytes += file.size;
    work.render();
  }
  for (let i = 0; i < files.length; i += 6) {
    await work.resume;
    signal.throwIfAborted();
    // Wait for every cache write before releasing the writer lock.
    const results = await Promise.allSettled(files.slice(i, i + 6).map(copy));
    const error = results.find(result => result.status === 'rejected');
    if (error) throw error.reason;
  }
  await work.resume;
  signal.throwIfAborted();
  // This single atomic index write per book publishes a complete, verified
  // set. Neither a network failure nor an interrupted update drops the old set.
  work.committing = true;
  for (const list of entries) {
    await index.put(list[1].url, new Response(JSON.stringify(list.map(file => file.key))));
  }
}
