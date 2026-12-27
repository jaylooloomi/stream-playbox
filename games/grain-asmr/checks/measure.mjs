import { build } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
const here = import.meta.dirname;
const original = process.argv[3] === 'original';
const vintage = process.argv[3] === 'vintage';
const revision = vintage ? 'a224c8b' : 'c6d3624';
function historical(file) {
  return execFileSync('git', ['show', revision + ':games/grain-asmr/' + file], {
    encoding: 'utf8',
  });
}
const read = (name) => fs.readFileSync(path.join(here, name), 'utf8');
await build({
  logLevel: 'error',
  build: { outDir: process.argv[2] },
  plugins: [
    {
      name: 'grain-stream-measure',
      enforce: 'pre',
      transformIndexHtml: {
        order: 'pre',
        handler(html, ctx) {
          if (vintage && ctx.path.endsWith('/games/grain-asmr/index.html'))
            return historical('index.html');
          return html;
        },
      },
      load(id) {
        if (
          (original || vintage) &&
          id.includes('/games/grain-asmr/') &&
          id.endsWith('.js')
        ) {
          const source = historical(path.basename(id));
          if (original && id.endsWith('/sounds.js'))
            return source.replace(
              'feedback(ctx, output, kind, level);',
              'window.noteCue(ctx.currentTime, kind);feedback(ctx, output, kind, level);',
            );
          return source;
        }
      },
      transform(src, id) {
        if (vintage || !id.endsWith('/games/grain-asmr/main.js')) return;
        for (const [old, replacement] of [
          [
            'function frame(now) {',
            'function frame(now) { frames++; frameSample(now);',
          ],
          [
            '      advance();',
            '      const t0=performance.now();advance();sampleStep(performance.now()-t0); trackFinish();',
          ],
          [
            'function cue(kind, at = cursor) {',
            'function cue(kind, at = cursor) {events[kind]=(events[kind]||0)+1; logCue(kind);',
          ],
        ]) {
          if (src.split(old).length !== 2) throw Error(old);
          src = src.replace(old, replacement);
        }
        return (
          src +
          '\n' +
          read('stream.js') +
          '\n' +
          (original ? 'const finale=null;' : '') +
          read('measure.js')
        );
      },
    },
  ],
});
