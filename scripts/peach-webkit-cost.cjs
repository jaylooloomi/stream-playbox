// Windows WebKit only. Run against npm run build with Playwright available.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { webkit } = require('playwright');
const { serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await webkit.launch();
  try {
    const deviceScaleFactor = Number(process.argv[2] ?? 1);
    assert([1, 2].includes(deviceScaleFactor));
    const page = await browser.newPage({
      viewport: { width: 360, height: 640 },
      deviceScaleFactor,
    });
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await serve(page);
    await page.addInitScript((forceAA) => {
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options, ...rest) {
        if (type !== 'webgl2') return get.call(this, type, options, ...rest);
        const context = get.call(this, type, forceAA ? { ...options, antialias: true } : options);
        if (context) window.multisampled = context.getContextAttributes().antialias;
        return context;
      };
      let seed = 4927;
      Math.random = () => {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
      };
      const proto = CanvasRenderingContext2D.prototype;
      const draw = proto.drawImage;
      window.framesSent = [];
      let handoff = false;
      proto.drawImage = function (...args) {
        // carry() copies a 512px sticker sprite to the airborne layer.
        if (this.canvas.width === 512 && args[0].width === 512) handoff = true;
        if (this.canvas.parentElement !== document.body)
          return draw.apply(this, args);
        const start = performance.now();
        draw.apply(this, args);
        window.framesSent.push([start, performance.now() - start, handoff]);
        handoff = false;
      };
    }, process.argv.includes('--aa'));
    await page.goto(localURL);
    const aa = await page.evaluate(() => window.multisampled);
    assert.equal(aa, process.argv.includes('--aa'));
    console.log('WebGL antialias', aa);
    await page.waitForSelector('#arrival', { state: 'hidden' });
    async function sample(mode, ms) {
      await page.waitForTimeout(800);
      const rows = await page.evaluate(async (duration) => {
        window.framesSent = [];
        await new Promise((resolve) => setTimeout(resolve, duration));
        return window.framesSent;
      }, ms);
      if (mode === 'idle') {
        assert.equal(rows.length, 0, 'Idle canvas copied');
        console.log('idle', ms, 'ms, zero copies');
        return;
      }
      assert(rows.length > 2, 'Expected Windows WebKit presentation path');
      const p95 = (a) => a.sort((x, y) => x - y)[Math.ceil(a.length * 0.95) - 1];
      const gaps = rows.slice(1).map(([t], i) => t - rows[i][0]);
      const costs = rows.map(([, cost]) => cost);
      if (mode === 'case') {
        const swaps = gaps.filter((_, i) => rows[i + 1][2]);
        assert(swaps.length > 0, 'No sticker handoffs');
        console.log('Case handoff gaps (ms)', swaps, 'max gap', Math.max(...gaps));
      }
      const total = (a) => a.reduce((s, n) => s + n, 0);
      console.log(mode, {
        copies: rows.length,
        fps: +(1000 * gaps.length / total(gaps)).toFixed(1),
        gapP95ms: p95(gaps),
        copyMeanMs: +(total(costs) / costs.length).toFixed(2),
        copyP95ms: p95(costs),
      });
    }
    const pixels = await page.locator('body > canvas').evaluate((canvas) => [
      canvas.width, canvas.height,
    ]);
    assert.deepEqual(pixels, [360 * deviceScaleFactor, 640 * deviceScaleFactor]);
    console.log('WebKit', browser.version(), pixels);
    await page.waitForTimeout(3000);
    console.log('Preview', await page.locator('body > canvas').evaluate(
      (canvas) => [canvas.width, canvas.height],
    ));
    const output = page.locator('body > canvas');
    if (process.argv.includes('--smooth'))
      await page.addStyleTag({content:'body > canvas { image-rendering: auto !important }'});
    console.log('Scaling', await output.evaluate(c => getComputedStyle(c).imageRendering));
    for (const [i, mode] of ['case', 'film', 'nail'].entries()) {
      await page.locator('header button').nth(i).click();
      await sample(mode, 5000);
    }
    if (process.argv.includes('--preview'))
      await output.screenshot({path: require('node:path').join(
        require('node:os').tmpdir(), 'peach-loop-' + process.argv.includes('--smooth') + '.png')});
    await page.click('#make');
    assert.equal(await output.evaluate(c => getComputedStyle(c).imageRendering), 'auto');
    await page.mouse.move(180, 230);
    await page.mouse.down();
    await page.mouse.move(180, 345, { steps: 12 });
    await page.mouse.up();
    if (process.argv.includes('--preview'))
      await page.locator('body > canvas').screenshot({path: require('node:path').join(
        require('node:os').tmpdir(), 'peach-aa-' + aa + '.png')});
    assert(await page.isEnabled('#undo'), 'Missing nail stroke');
    await sample('idle', 3000);
    await page.click('#finish');
    const download = page.waitForEvent('download');
    await page.click('#save');
    const png = await readFile(await (await download).path());
    assert.equal(png.readUInt32BE(16), 1080);
    assert.equal(png.readUInt32BE(20), 1920);
    console.log('stroke and portrait export passed');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
}
run().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
