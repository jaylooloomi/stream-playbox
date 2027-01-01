import { build } from 'vite';
import { copyFile, mkdir, readFile, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';

const outputDir = resolve(process.argv[2] || 'playtest');
const { output } = await build({
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    target: 'es2022',
    cssCodeSplit: false,
    rollupOptions: {
      input: resolve('src/bead-pen/startup.ts'),
      output: { inlineDynamicImports: true },
    },
  },
});
const script = output.find((file) => file.type === 'chunk');
const css = output.find((file) => file.fileName.endsWith('.css'));
if (!script || !css || output.length !== 2)
  throw Error('Unexpected extra dependencies in offline bundle');
const license = await readFile('node_modules/three/LICENSE', 'utf8');
const tracks = [];
for (const name of ['rain', 'tide', 'forest', 'orbit', 'toys']) {
  const bytes = await readFile('public/bead-pen/' + name + '.mp3');
  tracks.push(
    `<script type="audio/mpeg" id="audio-${name}">data:audio/mpeg;base64,${bytes.toString('base64')}</script>`,
  );
}
const template = (await readFile('games/bead-pen/index.html', 'utf8')).replaceAll('%LOBBY%', './');
const entry =
  '<script type="module" src="../../src/bead-pen/startup.ts"></script>';
if (!template.includes(entry)) throw Error('Missing bead pen entry');
const html = template.replace(entry, () =>
  [
    `<!-- Three.js\n${license} -->`,
    `<style>${css.source}</style>`,
    ...tracks,
    `<script type="module">${script.code.replace(/<\/script/gi, '<\\/script')}</script>`,
  ].join('\n'),
);
await mkdir(outputDir, { recursive: true });
await writeFile(resolve(outputDir, 'Magnetic-Pen.html'), html);
await copyFile('docs/bead-pen-observation.html', resolve(outputDir, 'Observation.html'));
console.log(outputDir, Buffer.byteLength(html));
