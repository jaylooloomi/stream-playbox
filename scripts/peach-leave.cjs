// Run against npm run build. Check native reload dialogs as well as their removal.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(page);
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(localURL);
    const click = (selector) => page.locator(selector).click();
    const guarded = () => page.evaluate(() =>
      !window.dispatchEvent(new Event('beforeunload', { cancelable: true })),
    );
    async function stay() {
      const dialog = page.waitForEvent('dialog');
      await page.evaluate(() => setTimeout(() => location.reload(), 0));
      const prompt = await dialog;
      assert.equal(prompt.type(), 'beforeunload');
      await prompt.dismiss();
    }
    await page.waitForSelector('#make');
    assert.equal(await guarded(), false);
    await click('#make');
    assert.equal(await guarded(), false);
    await page.mouse.click(180, 270);
    assert(await page.isEnabled('#finish'));
    await stay();
    await click('#undo');
    assert(await page.isEnabled('#redo'));
    await stay();
    await click('#watch');
    await stay();
    await page.locator('header button').nth(0).click();
    assert(await page.isEnabled('#redo'));
    await click('#redo');
    await click('#finish');
    assert.equal(await guarded(), false);
    await click('#again');
    await page.mouse.click(180, 270);
    assert.equal(await guarded(), true);
    await click('#fresh');
    await click('#draft-choice [value=replace]');
    await page.waitForSelector('#undo:disabled');
    assert.equal(await guarded(), false);
    const tab = (index) => page.locator('header button').nth(index).click();
    await tab(1);
    await page.mouse.move(180, 150);
    await page.mouse.down();
    await page.mouse.move(180, 300, { steps: 4 });
    await page.mouse.up();
    assert(await page.isEnabled('#undo'));
    assert.equal(await guarded(), true);
    await tab(2);
    await click('#coat');
    await click('#finish');
    await stay();
    await tab(1);
    assert(await page.isEnabled('#undo'));
    await click('#fresh');
    await click('#draft-choice [value=replace]');
    await page.waitForSelector('#undo:disabled');
    assert.equal(await guarded(), false);
    assert.deepEqual(errors, []);
    console.log('Reload cancellation, hidden redo, finish and replacement passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
