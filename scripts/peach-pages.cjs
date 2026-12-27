// Build with VITE_BASE_PATH=/vtuber-playbox/ before running this test.
const assert = require('node:assert/strict');
const path = require('node:path');
const { launch } = require('./peach-browser.cjs');

async function run() {
  const root = path.resolve(process.argv[2] || 'dist');
  const base = 'http://localhost/vtuber-playbox/';
  const game = base + 'games/peach-studio/';
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
    page.setDefaultTimeout(12000);
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    await page.route('**/*', async (route) => {
      const url = new URL(route.request().url());
      if (!url.href.startsWith(base)) return route.abort();
      const relative = url.pathname.slice(new URL(base).pathname.length);
      const file = path.resolve(root, relative, url.pathname.endsWith('/') ? 'index.html' : '');
      assert(file.startsWith(root + path.sep));
      await route.fulfill({ path: file }).catch(async (err) => {
        errors.push(err.message);
        await route.abort();
      });
    });
    await page.goto(base);
    const card = page.locator('[data-game-id=peach-studio]');
    await card.scrollIntoViewIfNeeded();
    await card.locator('img').evaluate((image) => image.decode());
    for (const link of ['.card-main-link', '.btn-play'])
      assert.equal(await card.locator(link).evaluate((a) => a.href), game);
    await card.locator('.btn-play').click();
    await page.waitForURL(game);
    await page.click('#sound');
    for (const [id, track] of [['music', 3], ['rain', 6]]) {
      const loaded = page.waitForResponse(base + 'peach-audio/' + track + '.mp3');
      await page.click('#' + id);
      assert((await loaded).ok());
      await page.waitForSelector('#' + id + '[aria-pressed=true]');
    }
    await page.click('#done');
    await page.click('#share');
    const link = await page.inputValue('#link');
    assert(link.startsWith(game + '#look='));
    await page.goto('about:blank');
    await page.goto(link);
    await page.click('#share');
    assert.equal(await page.inputValue('#link'), link);
    assert.deepEqual(errors, []);
    console.log('Pages portal, cover, game, music, rain and shared replay passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
