// Run after npm run build with Playwright Firefox and WebKit installed.
const assert = require('node:assert/strict');
const { firefox, webkit } = require('playwright');
const { serve, localURL } = require('./peach-browser.cjs');

async function check(engine) {
  const browser = await engine.launch();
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
    async function verify(name, gesture) {
      const before = await artwork();
      await gesture();
      const after = await artwork();
      assert(!after.equals(before), name + ' did not change');
      await click('#undo');
      assert((await artwork()).equals(before), name + ' undo');
      await click('#redo');
      assert((await artwork()).equals(after), name + ' redo');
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
      await page.setViewportSize({ width: 390, height: 844 });
      await artwork();
      await page.setViewportSize({ width: 360, height: 640 });
      assert((await artwork()).equals(half), 'Film after viewport resize');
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
