const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport:{width:480,height:320},hasTouch:true,isMobile:true});
    page.setDefaultTimeout(8000);
    await serve(page);
    await page.goto(localURL + '#look=42321-p');
    await page.tap('#make');
    await page.touchscreen.tap(240,160);
    await page.tap('#finish');
    for (const [width,height] of [[480,320],[540,300],[568,320],[667,375],[844,390]]) {
      await page.setViewportSize({width,height});
      const tabs = await page.locator('header nav').boundingBox();
      for (const id of ['revise','process']) {
        const button = page.locator('#' + id);
        const rect = await button.boundingBox();
        assert(rect.y >= tabs.y + tabs.height && rect.y + rect.height <= height &&
          rect.x >= 0 && rect.x + rect.width < width / 2 - height / 4,
          JSON.stringify({width,height,id,rect}));
        await button.tap({trial:true});
      }
      for (const button of await page.locator('#result button:visible').all())
        await button.tap({trial:true});
    }
    await page.setViewportSize({width:480,height:320});
    const [photo] = await Promise.all([page.waitForEvent('download'), page.tap('#save')]);
    assert.equal(await photo.failure(), null);
    await page.tap('#share-case');
    assert.match(await page.inputValue('#link'), /!n[12]/);
    await page.tap('#invite form button:last-child');
    await page.tap('#process');
    await page.tap('#step-end');
    await page.tap('#revise');
    assert(await page.isEnabled('#undo'));
    const tabs = page.locator('header nav button');
    await tabs.first().tap();
    await page.touchscreen.tap(240,160);
    await page.tap('#finish');
    assert(await page.isHidden('#process'));
    await page.tap('#revise');
    assert(await page.isEnabled('#undo'));
    await tabs.nth(1).tap();
    for (let i = 0; i < 3 && await page.isVisible('#edit'); i++) {
      await page.mouse.move(240,80);
      await page.mouse.down();
      await page.mouse.move(240,245);
      await page.mouse.up();
    }
    assert(await page.isVisible('#result'));
    await page.tap('#revise');
    assert.match(await page.textContent('#hint'), / 0%$/);
    console.log('Five landscape sizes, photo, share, playback and editing passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
