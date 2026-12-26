// With Vite running and playwright available on NODE_PATH:
// node scripts/spin-regression.cjs http://localhost:5173
const { chromium } = require('playwright');
const assert = require('node:assert/strict');

(async () => {
  const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] });
  try {
    const page = await browser.newPage({ hasTouch: true, viewport: { width: 390, height: 844 } });
    page.on('pageerror', error => { console.error(error); process.exitCode = 1; });
    await page.goto(process.argv[2] + '/games/spin-arena/?debug=1');
    const act = name => page.locator('[data-act="' + name + '"]').first();
    const results = {};
    for (const clear of [true, false]) {
      await act('plates').click();
      // Hold only the first decode, then let it finish after the later action.
      await page.evaluate(() => {
        const app = window.__app;
        const take = app.takePicture.bind(app);
        app.takePicture = input => {
          app.takePicture = take;
          return window.firstUpload = take(input);
        };
        const decode = Image.prototype.decode;
        Image.prototype.decode = async function () {
          Image.prototype.decode = decode;
          const wait = new Promise(resolve => { window.releaseDecode = resolve; });
          await decode.call(this);
          await wait;
        };
      });
      const upload = color => page.locator('[data-file="0"]').setInputFiles({
        name: color + '.svg', mimeType: 'image/svg+xml',
        buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128"><rect width="128" height="128" fill="' + color + '"/></svg>'),
      });
      await upload('red');
      await page.waitForFunction(() => !!window.releaseDecode);
      if (clear) await act('plateClear').click();
      else {
        await upload('blue');
        await page.waitForFunction(() => !!window.__app.own[0].img);
      }
      const expected = await page.evaluate(() => window.__app.own[0].img);
      await page.evaluate(() => { window.releaseDecode(); return window.firstUpload; });
      await page.reload();
      await page.waitForFunction(() => !!window.__app);
      results[clear ? 'clear' : 'replace'] = await page.evaluate(() => window.__app.own[0].img) === expected;
    }
    await act('solo').click();
    await act('go').click();
    const state = () => page.evaluate(() => window.__app.audio.ctx.state);
    for (const input of ['arrow', 'quality', 'touch']) {
      await page.keyboard.press('p');
      await page.waitForFunction(() => window.__app.audio.ctx.state === 'suspended');
      if (input === 'arrow') await page.keyboard.press('ArrowLeft');
      if (input === 'quality') await page.locator('[data-act="quality"][data-v="low"]').click();
      if (input === 'touch') await page.touchscreen.tap(195, 420);
      await page.waitForTimeout(180);
      results[input] = await state() === 'suspended';
      await act('resume').tap();
      await page.waitForFunction(() => window.__app.audio.ctx.state === 'running');
    }
    console.log(results);
    assert.ok(Object.values(results).every(Boolean));
  } finally { await browser.close(); }
})();
