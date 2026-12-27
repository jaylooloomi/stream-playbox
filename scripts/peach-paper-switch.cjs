const assert = require('node:assert/strict');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true,
      deviceScaleFactor: process.argv.includes('--detail') ? 3 : 1,
    });
    page.setDefaultTimeout(8000);
    await serve(page);
    const stars = process.argv.includes('--stars');
    const recipe = stars ? '#look=51230-p' : '#look=51310-p';
    await page.goto(localURL + recipe);
    const tap = (id) => page.tap('#' + id);
    const shot = () => page.screenshot({ clip: {x: 84, y: 112, width: 152, height: 326} });
    await tap('make');
    for (const [width, height] of [[568, 320], [320, 568]]) {
      await page.setViewportSize({width, height});
      for (const button of await page.locator('#edit button').all()) {
        const rect = await button.boundingBox();
        assert(rect && rect.x >= 0 && rect.y >= 0 &&
          rect.x + rect.width <= width && rect.y + rect.height <= height);
        if (await button.isEnabled()) await button.tap({ trial: true });
      }
    }
    const initial = await shot();
    const count = async () => Number((await page.textContent('#hint')).match(/(\d+) 顆氣泡/)[1]);
    const startCount = await count();
    const crossBlade = async steps => {
      await page.mouse.move(110, 220);
      await page.mouse.down();
      await page.mouse.move(210, 240, { steps });
      await page.mouse.up();
      const image = await shot();
      await tap('undo');
      return image;
    };
    assert((await crossBlade(1)).equals(await crossBlade(20)), 'Blade pressure changed with sample rate');
    const diagonal = async steps => {
      await page.mouse.move(160, 160);
      await page.mouse.down();
      await page.mouse.move(309, 340, { steps });
      await page.mouse.up();
      const label = await page.textContent('#hint');
      const progress = Number(label.match(/(\d+)%/)[1]);
      assert(progress > 0 && progress < 100, label);
      await tap('undo');
      assert(await photoDrift(page, initial, await shot()) <= 1, 'Undo diagonal swipe');
      return progress;
    };
    const fast = await diagonal(1), slow = await diagonal(18);
    console.log('Diagonal swipe progress', fast, slow);
    assert(Math.abs(fast - slow) <= 1);
    await page.mouse.move(126, 133);
    await page.mouse.down();
    await page.mouse.move(150, 287, { steps: 6 });
    await page.mouse.up();
    const half = await shot();
    if (stars && process.argv.includes('--preview'))
      await page.screenshot({path: 'docs/peach-studio/twilight-film.png'});
    if (process.argv.includes('--detail')) {
      await page.screenshot({path: 'docs/peach-studio/blade-detail.png',
        clip: {x: 60, y: 180, width: 200, height: 146}});
      return;
    }
    const progress = await page.textContent('#hint');
    assert(!progress.endsWith(' 0%'));
    assert(await count() < startCount);
    const images = [half];
    for (let i = 0; i < 4; i++) {
      await tap('paper');
      assert.equal(await page.textContent('#hint'), progress);
      images.push(await shot());
      if (i === 0 && process.argv.includes('--photos')) {
        await page.waitForTimeout(400);
        await page.screenshot({path: 'docs/peach-studio/paper-switch.png'});
      }
    }
    assert.equal(new Set(images.map((v) => v.toString('base64'))).size, 4);
    assert(half.equals(images[4]), 'Returning to original changed blade or bubbles');
    for (let i = 3; i >= 1; i--) {
      await tap('undo');
      assert(await photoDrift(page, images[i], await shot()) <= 1, 'Wallpaper undo ' + i);
    }
    await page.locator('header button').nth(2).tap();
    await page.locator('header button').nth(1).tap();
    assert(await photoDrift(page, images[1], await shot()) <= 1, 'Lost draft wallpaper');
    await tap('redo');
    assert(await photoDrift(page, images[2], await shot()) <= 1, 'Lost wallpaper redo');
    await tap('undo');
    await tap('undo');
    await tap('undo');
    assert(await photoDrift(page, initial, await shot()) <= 1, 'Lost original film');
    assert.equal(await count(), startCount);
    const complete = async (share = false) => {
      await page.mouse.move(160, 113);
      await page.mouse.down();
      let sealed = false;
      for (let y = 387; y <= 500; y += 5) {
        await page.mouse.move(160, y);
        const label = await page.textContent('#hint');
        if (label.includes('放開就會自動貼好')) sealed = true;
        if (label.endsWith(' 100%')) break;
      }
      assert(sealed, 'Missing edge guidance after the last bubble');
      assert.match(await page.textContent('#hint'), /放開就會自動貼好 · 100%/);
      await page.mouse.up();
      await page.waitForSelector('#result:not([hidden])');
      if (share) {
        await tap('share-case');
        const url = await page.inputValue('#link');
        assert.equal(new URL(url).hash, recipe + '.w1');
        await page.tap('#invite form button:last-child');
        const guest = await browser.newPage({
          viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true,
        });
        guest.setDefaultTimeout(8000);
        await serve(guest);
        await guest.goto(url);
        await guest.tap('#share');
        assert.equal(await guest.inputValue('#link'), url);
        await guest.tap('#invite form button:last-child');
        await guest.tap('#make');
        assert((await guest.textContent('#hint')).endsWith(' 0%'));
        await guest.mouse.move(126, 133);
        await guest.mouse.down();
        await guest.mouse.move(150, 287, { steps: 6 });
        await guest.mouse.up();
        assert.equal(await guest.textContent('#hint'), progress);
        const replay = await guest.screenshot({ clip: {x: 84, y: 112, width: 152, height: 326} });
        assert(images[1].equals(replay), 'Shared wallpaper or bubbles changed');
        await guest.tap('#paper');
        await guest.mouse.move(160, 113);
        await guest.mouse.down();
        await guest.mouse.move(160, 500, { steps: 6 });
        await guest.mouse.up();
        await guest.tap('#share-case');
        assert.equal(new URL(await guest.inputValue('#link')).hash, recipe + '.w2');
        await guest.close();
      }
      await tap('compare');
    };
    await tap('paper');
    await complete(true);
    await complete();
    await page.waitForSelector('#pair[open]');
    const pictures = () => page.locator('#duo canvas').evaluateAll(
      (nodes) => nodes.map((node) => node.toDataURL()),
    );
    const pair = await pictures();
    assert.notEqual(pair[0], pair[1]);
    if (process.argv.includes('--photos')) {
      await page.waitForTimeout(350);
      await page.screenshot({path: 'docs/peach-studio/paper-pair.png'});
    }
    async function checkLinks() {
      for (const [side, layout] of [['a', 1], ['b', 2]]) {
        await tap('share-' + side);
        assert.equal(new URL(await page.inputValue('#link')).hash, recipe + '.w' + layout);
        await page.tap('#invite form button:last-child');
        assert(await page.isVisible('#pair[open]'));
      }
    }
    await page.setViewportSize({width: 568, height: 320});
    await checkLinks();
    assert(await page.locator('#pair').evaluate(p => p.scrollHeight <= p.clientHeight && p.scrollWidth <= p.clientWidth));
    await page.setViewportSize({width: 320, height: 568});
    for (const value of ['edit-a', 'edit']) {
      await page.tap('#pair [value=' + value + ']');
      await page.waitForSelector('#edit');
      await complete();
      await page.waitForSelector('#pair[open]');
      assert.deepEqual(await pictures(), pair, 'Changed layout after ' + value);
      await checkLinks();
    }
    console.log(progress, 'four layouts, draft, undo and redo passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode = 1; });
