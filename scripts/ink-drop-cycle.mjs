import { build } from 'vite';
import { resolve } from 'node:path';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';

// Build an isolated, instrumented copy. Never include probes in the player bundle.
const outDir = mkdtempSync(resolve(tmpdir(), 'ink-cycle-'));
const hooks = {
  'main.js': [
    ['history.clip(i)', "measurePK('clip',()=>history.clip(i))"],
    [
      'sampleReplay(clip, replayTime)',
      "measurePK('sample',()=>sampleReplay(clip,replayTime))",
    ],
    [
      'challenge.save(clip.puzzle, round, names[clip.side]);',
      "measurePK('puzzle',()=>challenge.save(clip.puzzle,round,names[clip.side]));",
    ],
    [
      'renderer.render(scene, camera);',
      "measurePK('draw',()=>renderer.render(scene,camera));",
    ],
    [
      'if (result !== null) finish(result);',
      "if(result!==null) measurePK('finish',()=>finish(result));",
    ],
    ['else start();', "else measurePK('start',()=>start());"],
    [
      'if (autoReplay) toggleReplay();',
      "if(autoReplay) measurePK('replay',()=>toggleReplay());",
    ],
    ['Math.floor(Math.random() * 4294967296)', 'nextSeedPK()'],
  ],
  'broadcast.js': [
    [
      'function paint(item, grid) {',
      "function paint(item, grid) {if(item.created)markPK('qrWait',item.created);const qrStart=performance.now();",
    ],
    [
      'worker.postMessage(latest)',
      'worker.postMessage({...latest,created:performance.now()})',
    ],
    [
      "panel.classList.add('with-qr');",
      "panel.classList.add('with-qr');markPK('qr',qrStart);",
    ],
  ],
  'effects.js': [
    [
      'const data = await buffer(id);',
      'const data = await buffer(id);const audioStart=performance.now();',
    ],
    [
      'status.textContent = names[id];',
      "status.textContent=names[id];markPK('music:'+id,audioStart);",
    ],
  ],
};
await build({
  configFile: false,
  publicDir: false,
  base: '/vtuber-playbox/',
  logLevel: 'error',
  plugins: [
    {
      name: 'ink-cycle',
      enforce: 'pre',
      transform(src, id) {
        const file = id.split('/').at(-1);
        if (!id.includes('/games/ink-drop/') || !Object.hasOwn(hooks, file))
          return;
        // Also usable against the synchronous QR implementation in 43e29c1.
        const syncSite = "const code = qrcode(0, 'M');";
        const sites =
          file === 'broadcast.js' && src.includes(syncSite)
            ? [
                [syncSite, 'const qrStart=performance.now();' + syncSite],
                hooks[file].at(-1),
              ]
            : hooks[file];
        for (const [key, value] of sites) {
          if (!src.includes(key)) throw Error('Missing probe site: ' + key);
          src = src.replaceAll(key, value);
        }
        return src;
      },
    },
  ],
  build: {
    outDir,
    emptyOutDir: false,
    rollupOptions: { input: { inkDrop: resolve('games/ink-drop/index.html') } },
  },
});
console.log(outDir);
