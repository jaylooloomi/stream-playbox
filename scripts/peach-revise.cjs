const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  // Chrome can move a 2D canvas from GPU to CPU mid-run, changing gradient
  // rounding. Pin it to CPU so byte equality only measures restored work.
  const browser = await launch(['--disable-accelerated-2d-canvas']);
  try {
    const page = await browser.newPage({
      viewport: {width: 320, height: 568}, hasTouch: true, isMobile: true,
    });
    page.setDefaultTimeout(8000);
    await serve(page);
    const tap = id => page.tap('#' + id);
    async function photo() {
      const [file] = await Promise.all([page.waitForEvent('download'), tap('save')]);
      return readFile(await file.path());
    }
    for (const code of ['20310-p', '42321-p', '51310-p.w3']) {
      await page.goto('about:blank');
      await page.goto(localURL + '#look=' + code);
      await tap('keep');
      const before = await photo();
      for (const [width, height] of [[568,320], [320,568]]) {
        await page.setViewportSize({width, height});
        const button = page.locator('#revise');
        await button.tap({trial: true});
        const box = await button.boundingBox();
        assert(box.x >= 0 && box.y >= 0 && box.x + box.width <= width &&
          box.y + box.height <= height);
      }
      await tap('revise');
      assert(await page.isHidden('#result'));
      assert.equal(await page.textContent('#finish'), '完成');
      if (code.startsWith('51')) {
        assert((await page.textContent('#hint')).endsWith(' 0%'));
        await page.mouse.move(160, 107);
        await page.mouse.down();
        await page.mouse.move(160, 500, { steps: 6 });
        await page.mouse.up();
      } else {
        await tap(code.startsWith('42') ? 'coat' : 'theme');
        await tap('undo');
        await tap('finish');
      }
      assert.equal(await page.textContent('#compare'), '留作 A');
      assert(before.equals(await photo()), 'Changed work ' + code);
      await tap('resume');
      await tap('next');
      await tap('next');
      await tap('recent');
      assert(before.equals(await photo()), 'Lost completed work ' + code);
      assert(await page.isHidden('#recent'));
      console.log('Kept, revised and matched photo', code);
    }
    await tap('revise');
    await page.mouse.move(160, 140);
    await page.mouse.down();
    await page.mouse.move(160, 250, { steps: 4 });
    await page.mouse.up();
    const progress = await page.textContent('#hint');
    assert(!progress.endsWith(' 0%'));
    await page.evaluate(() => { location.hash = '#look=51110-p'; });
    await tap('keep');
    await tap('resume');
    await tap('recent');
    await tap('revise');
    await page.tap('#draft-choice [value=cancel]');
    assert(await page.isVisible('#result'));
    await tap('revise');
    await page.tap('#draft-choice [value=resume]');
    await page.waitForSelector('#edit:not([hidden])');
    assert.equal(await page.textContent('#hint'), progress);
    console.log('Draft survived cancel and resume', progress);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
