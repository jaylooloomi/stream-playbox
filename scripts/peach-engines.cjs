// Run after npm run build with Playwright Firefox and WebKit installed.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { firefox, webkit } = require('playwright');
const { serve, localURL } = require('./peach-browser.cjs');

async function check(engine) {
  const browser = await engine.launch({
    // PEACH_FIREFOX or PEACH_WEBKIT selects an already installed build.
    executablePath: process.env['PEACH_' + engine.name().toUpperCase()] || undefined,
  });
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    page.setDefaultTimeout(15000);
    const errors = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await serve(page);
    await page.goto(localURL);
    const click = (selector) => page.locator(selector).click();
    const tab = (index) => page.locator('header button').nth(index).click();
    async function drag(x, y, endX, endY) {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(endX, endY, { steps: 5 });
      await page.mouse.up();
    }
    const artwork = async () => {
      await page.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      return page.screenshot({ clip: { x: 105, y: 157, width: 150, height: 280 } });
    };
    // Compositing can finish later than the page's animation callbacks.
    async function expectArtwork(expected, label) {
      const deadline = Date.now() + 3000;
      do {
        if ((await artwork()).equals(expected)) return;
      } while (Date.now() < deadline);
      assert.fail(label);
    }
    async function verify(name, gesture) {
      const before = await artwork();
      await gesture();
      const after = await artwork();
      assert(!after.equals(before), name + ' did not change');
      await click('#undo');
      await expectArtwork(before, name + ' undo');
      await click('#redo');
      await expectArtwork(after, name + ' redo');
    }
    await click('#make');
    await drag(30, 350, 180, 300);
    assert(await page.isEnabled('#finish'), 'Sticker drop');
    await click('#undo');
    assert(await page.isDisabled('#finish'), 'Sticker undo');
    await tab(1);
    await verify('Film', () => drag(130, 130, 130, 320));
    await tab(2);
    await click('[data-tool=french]');
    await page.locator('#tray button').nth(7).click();
    await verify('French tip', () => drag(180, 280, 180, 220));
    await tab(1);
    assert(await page.isEnabled('#undo'), 'Film history lost');
    if (process.argv.includes('--resize')) {
      const half = await artwork();
      for (const [width, height] of [[390, 844], [740, 360]]) {
        await page.setViewportSize({ width, height });
        await page.waitForFunction(
          ([w, h]) => {
            const canvas = document.querySelector('body > canvas');
            return canvas.width === w && canvas.height === h;
          },
          [width, height],
        );
        const resized = await page.screenshot({
          clip: { x: width / 2 - 50, y: height / 2 - 50, width: 100, height: 100 },
        });
        const colors = await page.evaluate(async (png) => {
          const image = new Image();
          image.src = 'data:image/png;base64,' + png;
          await image.decode();
          const ctx = document.createElement('canvas').getContext('2d');
          ctx.drawImage(image, 0, 0);
          const pixels = ctx.getImageData(0, 0, 100, 100).data;
          return new Set(new Uint32Array(pixels.buffer)).size;
        }, resized.toString('base64'));
        assert(colors > 32, 'Missing artwork at width ' + width);
        await page.setViewportSize({ width: 360, height: 640 });
        await expectArtwork(half, 'Film after viewport resize ' + width);
      }
    }
    await drag(180, 115, 180, 550);
    const download = page.waitForEvent('download');
    await click('#save');
    const png = await readFile(await (await download).path());
    assert.equal(png.readUInt32BE(16), 1080);
    assert.equal(png.readUInt32BE(20), 1920);
    if (process.argv.includes('--pair')) {
      await click('#compare');
      await drag(180, 110, 180, 585);
      await click('#compare');
      const pair = page.locator('#pair[open]');
      await pair.waitFor();
      const issues = [];
      for (const [width, height] of [
        [320,568], [568,320], [768,520], [820,540], [1280,720],
        [600,600], [601,600], [390,420], [375,667], [360,640],
      ]) {
        await page.setViewportSize({width, height});
        await page.waitForFunction(([w,h]) => innerWidth === w && innerHeight === h, [width,height]);
        const overflow = await pair.evaluate(d => [d.scrollWidth - d.clientWidth, d.scrollHeight - d.clientHeight]);
        if (overflow.some(n => n > 1)) issues.push({width, height, overflow});
        await click('#enlarge');
        assert.equal(await pair.locator('form button:visible').count(), 0);
        const [a,b] = await pair.locator('#duo canvas').evaluateAll(nodes =>
          nodes.map(n => n.getBoundingClientRect().toJSON()));
        assert(a.width > 0 && a.width === b.width && a.height === b.height);
        assert(a.left >= 0 && a.top >= 0 && b.right <= width && b.bottom <= height);
        assert(a.right < b.left || a.bottom < b.top);
        await click('#duo');
      }
      const links = [];
      for (const side of ['a', 'b']) {
        await click('#share-' + side);
        links.push(await page.inputValue('#link'));
        await click('#invite form button:last-child');
        await pair.waitFor();
      }
      assert.notEqual(links[0], links[1]);
      const saving = page.waitForEvent('download');
      await click('#pair-save');
      const poster = await readFile(await (await saving).path());
      assert.equal(poster.readUInt32BE(16), 1440);
      assert.equal(poster.readUInt32BE(20), 1460);
      assert.deepEqual(issues, [], 'Comparison scrolls ' + JSON.stringify(issues));
    }
    assert.deepEqual(errors, []);
    console.log(engine.name(), browser.version(), 'passed');
  } finally {
    await browser.close();
  }
}

Promise.allSettled([firefox, webkit].map(check)).then((results) => {
  for (const [i, result] of results.entries()) {
    if (result.status === 'rejected') {
      console.error([firefox, webkit][i].name(), result.reason);
      process.exitCode = 1;
    }
  }
});
