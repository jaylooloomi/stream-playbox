const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport:{width:320,height:568}, hasTouch:true});
    await serve(page);
    await page.addInitScript(() => {
      let seed = 57;
      Math.random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
      const queue = [];
      const nativeFrame = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => queue.push(cb);
      window.advance = () => {
        const start = performance.now();
        for (let i = 0; i < 80; i++)
          queue.splice(0).forEach(cb => cb(start + 200 * i));
        window.requestAnimationFrame = nativeFrame;
        queue.splice(0).forEach(cb => nativeFrame(cb));
      };
    });
    await page.goto(localURL + '?clean=1&theme=space&hold=20');
    const press = k => page.keyboard.press(k);
    const card = page.locator('#theme-card');
    const selected = card.locator('[aria-current=true]');
    await page.evaluate(() => window.advance());
    await press('Space');
    await page.waitForTimeout(350);
    const before = await page.screenshot();
    await press('v');
    assert.equal(await selected.textContent(), '4 星旅');
    await press('2');
    assert.equal(await selected.textContent(), '2 海洋');
    for (const [width,height] of [[320,568],[568,320],[320,240],[384,320],[320,568]]) {
      await page.setViewportSize({width,height});
      await page.waitForTimeout(300);
      const box = await card.boundingBox();
      assert(box.x >= 0 && box.x + box.width <= width && box.y >= 0 && box.y + box.height <= height, JSON.stringify({width,height,box}));
      if (width === 320 && height === 240) {
        for (const button of await card.locator('button').all())
          await button.tap({trial:true});
        if (process.argv.includes('--photos')) await page.screenshot({path: 'docs/peach-studio/vote-compact.png'});
      }
      if (process.argv.includes('--photos') && Math.max(width,height) === 568)
        await page.screenshot({path: 'docs/peach-studio/vote-' + width + '.png'});
    }
    await press('0');
    assert.equal(await selected.count(), 0);
    await press('v');
    await page.waitForTimeout(300);
    assert(before.equals(await page.screenshot()), 'Vote card changed artwork or framing');
    await press('v');
    await press('h');
    assert(await card.isHidden());
    await press('v');
    assert(await card.isHidden());
    await page.tap('#share');
    await page.tap('#open-vote');
    assert(await card.isVisible());
    const state = await page.textContent('#play');
    await press('Tab');
    await card.locator('div button').first().focus();
    await press('Space');
    await page.waitForURL(url => url.searchParams.get('theme') === 'garden', {timeout:3000});
    assert.equal(await page.textContent('#play'), state);
    // A mouse choice followed by a number must not leave Space bound to
    // the earlier vote. Keyboard activation above still belongs to the button.
    await card.locator('div button').nth(1).click();
    await press('4');
    await press('Space');
    assert.equal(new URL(page.url()).searchParams.get('theme'), 'space');
    assert.notEqual(await page.textContent('#play'), state);
    await page.click('#mix-vote');
    await press('Space');
    assert.equal(await page.textContent('#play'), state);
    assert.equal(await selected.count(), 0);
    await card.locator('div button').first().focus();
    await press('2');
    await press('Space');
    assert.equal(new URL(page.url()).searchParams.get('theme'), 'ocean');
    assert.notEqual(await page.textContent('#play'), state);
    await press('Space');
    for (const [width,height] of [[320,568],[568,320]]) {
      await page.setViewportSize({width,height});
      for (const [i, name] of ['garden','ocean','sweets','space'].entries()) {
        await card.locator('div button').nth(i).tap();
        assert.equal(new URL(page.url()).searchParams.get('theme'), name);
        assert.equal(await page.locator('body.clean').count(), 1);
      }
      await page.tap('#mix-vote');
      assert.equal(await selected.count(), 0);
    }
    await page.tap('#close-vote');
    assert(await card.isHidden());
    assert.equal(await page.locator('body.clean').count(), 1);
    // Build a mixed history, rewind two entries, then reaffirm the current
    // theme. The immediate forward entry predates the ocean vote.
    const currentHash = () => page.evaluate(() => {
      document.querySelector('#share').click();
      const hash = new URL(document.querySelector('#link').value).hash;
      document.querySelector('#invite').close();
      return hash;
    });
    const currentPack = async () => Number((await currentHash()).match(/^#look=\d{3}(\d)/)[1]);
    await press('4');
    await press('ArrowRight');
    assert.equal(await currentPack(), 3);
    await press('2');
    await press('ArrowRight');
    assert.equal(await currentPack(), 1);
    await press('ArrowLeft');
    await press('ArrowLeft');
    await press('2');
    await press('ArrowRight');
    assert.equal(await currentPack(), 1, 'A confirmed vote lost to forward history');
    const ocean = await currentHash();
    await press('ArrowLeft');
    await press('2');
    await press('ArrowRight');
    assert.equal(await currentHash(), ocean, 'A matching forward entry was rerolled');
    await press('0');
    let lastPack = await currentPack();
    for (let i = 0; i < 15; i++) {
      await press('ArrowRight');
      const pack = await currentPack();
      assert.notEqual(pack, lastPack, 'Mixed rotation repeated the last broadcast theme');
      lastPack = pack;
    }
    console.log('Live card: theme, reset, framing, orientation and exit passed');
  } finally { await browser.close(); }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
