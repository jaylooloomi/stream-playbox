// Isolated, seeded 24-frame probes for comparing two checkouts.
// Run from the checkout root with Playwright available to Node.
const { launch, serve, localURL } = require('./peach-browser.cjs');
const { mkdir, readFile } = require('node:fs/promises');
const path = require('node:path');

async function run() {
  const dir = process.argv[2];
  if (dir) await mkdir(dir, { recursive: true });
  const url = localURL + '?clean=1' + (process.env.PEACH_NO_AA === '1' ? '&aa=0' : '');
  const browser = await launch([]);
  const errors = [];
  try {
    const hd = process.env.PEACH_HD === '1';
    const page = await browser.newPage({
      viewport: hd ? { width: 1920, height: 1080 } : { width: 360, height: 640 },
    });
    const { build } = await import('vite');
    const result = await build({
      configFile: false,
      logLevel: 'error',
      plugins: [
        {
          name: 'peach-replay',
          enforce: 'pre',
          transform(code, id) {
            if (!id.includes('/src/peach-studio/') || !id.endsWith('.ts'))
              return;

            if (hd && process.env.PEACH_NATIVE === '1' && id.endsWith('/main.ts')) {
              const threshold = 'pixels > 525000';
              if (!code.includes(threshold)) throw Error('Missing adaptive playback threshold');
              code = code.replace(threshold, 'false');
            }
            return code.replaceAll('Math.random', 'window.seeded');
          },
        },
      ],
      build: {
        write: false,
        target: 'es2022',
        rollupOptions: { input: path.resolve('games/peach-studio/index.html') },
      },
    });
    const files = new Map(
      result.output.map((item) => [
        '/' + item.fileName,
        Buffer.from(item.code || item.source),
      ]),
    );
    await serve(page, files);
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('crash', () => errors.push('Page crashed'));
    await page.addInitScript(() => {
      let seed = 862;
      window.seeded = () =>
        (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
      const gl = WebGL2RenderingContext.prototype;
      window.stats = { draws: 0, uploads: 0, tris: 0 };
      for (const k of [
        'drawArrays',
        'drawArraysInstanced',
        'drawElements',
        'drawElementsInstanced',
        'texSubImage2D',
      ]) {
        const orig = gl[k];
        gl[k] = function (...args) {
          if (k === 'texSubImage2D') stats.uploads++;
          else {
            stats.draws++;
            const arrays = k.startsWith('drawArrays');
            const instances = k.endsWith('Instanced') ? args[arrays ? 3 : 4] : 1;
            stats.tris += (instances * args[arrays ? 2 : 1]) / 3;
          }
          return orig.apply(this, args);
        };
      }
      const raf = window.requestAnimationFrame.bind(window);
      let t = performance.now();
      window.requestAnimationFrame = (fn) =>
        raf(() => fn(window.running ? (t += 50) : t));
      window.framesOf = (n) =>
        new Promise((ok) => {
          const times = [];
          let last = performance.now();
          function step() {
            const now = performance.now();
            times.push(now - last);
            last = now;
            if (--n) raf(step);
            else ok(times);
          }
          raf(step);
        });
    });
    await page.goto(url);
    await page.waitForSelector('body > canvas');
    console.log(await page.evaluate(() => {
      const gl = document.querySelector('body > canvas').getContext('webgl2');
      const info = gl?.getExtension('WEBGL_debug_renderer_info');
      return { renderer: info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : 'Renderer unavailable',
        samples: gl?.getParameter(gl.SAMPLES) };
    }));
    if (hd) {
      await page.evaluate(async () => {
        window.running = true;
        await framesOf(70);
        window.running = false;
      });
      console.log('Playback buffer', await page.evaluate(() => {
        const canvas = document.querySelector('body > canvas');
        return [canvas.width, canvas.height];
      }));
    }
    for (const i of [0, 1, 2]) {
      const mode = ['case', 'film', 'nail'][i];
      const sample = await page.evaluate(async (i) => {
        // Never let the animation advance between Playwright round trips.
        document.querySelectorAll('header button')[i].click();
        window.running = true;
        await framesOf(7);
        const start = performance.now();
        window.stats = { draws: 0, uploads: 0, tris: 0 };
        const times = await framesOf(24);
        window.running = false;
        const canvas = document.querySelector('body > canvas');
        return { ...stats, pixels: canvas.width * canvas.height, fps: 24000 / (performance.now() - start),
          p95ms: times.sort((a,b) => a-b)[22] };
      }, i);
      console.log(mode, sample);
      if (!sample.draws) errors.push(mode + ' did not render');
      if (i !== 0 && sample.uploads > 0)
        errors.push(
          mode +
            ' unexpectedly uploaded textures during the steady-state sweep',
        );
      await page.evaluate(() => document.getElementById('play').click());
      if (dir)
        await page.screenshot({ path: path.join(dir, 'mode-' + i + '.png') });
      if (dir && hd)
        await page.screenshot({path: path.join(dir, 'edge-' + i + '.png'),
          clip: {x:700, y:80, width:390, height:320}});
      await page.evaluate(() => document.getElementById('play').click());
    }
    if (hd) {
      const size = await page.evaluate(() => {
        document.getElementById('keep').click();
        document.getElementById('revise').click();
        const canvas = document.querySelector('body > canvas');
        return [canvas.width, canvas.height];
      });
      if (String(size) !== '1920,1080') errors.push('Reduced editor resolution');
      const download = page.waitForEvent('download');
      await page.evaluate(() => {
        document.getElementById('finish').click();
        document.getElementById('save').click();
      });
      const png = await readFile(await (await download).path());
      const photo = [png.readUInt32BE(16), png.readUInt32BE(20)];
      if (String(photo) !== '1080,1920') errors.push('Reduced photo resolution');
      console.log('Editor', size, 'photo', photo);
    }
    if (errors.length) throw Error(errors.join('\n'));
  } finally {
    await browser.close();
  }
}
run();
