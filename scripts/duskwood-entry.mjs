// Run against Vite with node scripts/duskwood-entry.mjs http://localhost:5173/
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = new URL(process.argv[2]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const page = await browser.newPage();
  // Keep the game logic and UI; skip the expensive render loop for menu checks.
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => (cb.name === 'frame' ? 0 : raf(cb));
  });
  const errors = [];
  page.on('pageerror', (error) => errors.push(error.message));
  for (const [width, height] of [
    [390, 844],
    [768, 1024],
    [1280, 800],
  ]) {
    await page.setViewportSize({ width, height });
    await page.goto(new URL('duskwood/?lang=zh-TW', base).href);
    for (const lang of ['zh-TW', 'en', 'ja', 'ko']) {
      if (lang !== 'zh-TW') {
        await page.click('#tongue');
        await page.click('#locales [lang="' + lang + '"]');
        await page.waitForURL((url) => url.searchParams.get('lang') === lang);
      }
      await page.click('#tongue');
      assert.equal(
        await page.getAttribute('#locales [aria-current]', 'lang'),
        lang,
      );
      await page.keyboard.press('ArrowDown');
      await page.keyboard.press('Escape');
      assert(await page.isHidden('#locales'));
      assert(
        await page
          .locator('#tongue')
          .evaluate((el) => el === document.activeElement),
      );
      assert(
        await page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
      for (const [selector, mode] of [
        ['.start', 'cpu'],
        ['.invite', 'arena'],
        ['.modes a', 'forest'],
      ]) {
        const params = new URL(
          await page.locator(selector).evaluate((el) => el.href),
        ).searchParams;
        assert.equal(params.get('lang'), lang);
        assert.equal(params.get('mode'), mode);
        if (selector === '.invite') assert.equal(params.get('host'), '1');
        if (selector === '.modes a') assert.equal(params.get('camp'), '1');
      }
      await page.click('[data-panel=duel]');
      const panel = page.locator('#duel');
      assert(await panel.evaluate((el) => el.scrollWidth <= el.clientWidth));
      const links = await panel.locator('section a').evaluateAll((items) =>
        items.map((a) => {
          const url = new URL(a.href);
          url.searchParams.delete('lang');
          return url.search;
        }),
      );
      assert.deepEqual(links, [
        '?mode=arena&host=1',
        '?mode=arena',
        '?mode=duel&host=1',
        '?mode=duel',
      ]);
      await page.keyboard.press('Escape');
      await page.click('[data-panel=about]');
      assert.match(await page.innerText('#about details p'), /2.*4/);
      await page.keyboard.press('Escape');
    }
  }
  // Never contact a public relay in automated checks.
  await page.routeWebSocket(/.*/, () => {});
  const game = (query) =>
    page.goto(new URL('games/duskwood/?lang=en&mode=' + query, base).href);
  for (const query of ['arena#room=invalid', 'duel&host=1']) {
    await game(query);
    await page.waitForSelector('#leave');
    await page.click('#help');
    assert(await page.isVisible('#guide .language-picker'));
    const before = page.url();
    await page.selectOption('.language-picker', 'ja');
    await page.click('#switchLanguage [value=cancel]');
    await page.waitForSelector('#switchLanguage', { state: 'detached' });
    assert.equal(page.url(), before);
    assert.equal(await page.inputValue('.language-picker'), 'en');
    await page.selectOption('.language-picker', 'ja');
    await page.click('#switchLanguage [value=switch]');
    await page.waitForURL((url) => url.searchParams.get('lang') === 'ja');
    const url = new URL(page.url());
    assert.equal(url.hash, '');
    assert(!url.searchParams.has('host'));
    assert.equal(url.searchParams.get('mode'), query.split(/[&#]/)[0]);
    await page.waitForSelector('#help');
    assert(await page.isHidden('#leave'));
  }
  for (const mode of ['forest', 'arena', 'cpu&arena=1', 'duel']) {
    await game(mode);
    await page.click('#settings');
    const hint = page.locator('#forestHint');
    assert.equal(await hint.isVisible(), mode !== 'duel');
    if (mode === 'duel') continue;
    assert.equal(
      (await hint.innerText()).includes('Reinforcements'),
      mode === 'forest',
    );
    assert.match(await hint.innerText(), /sideways/);
    await page.uncheck('#wind');
    assert.doesNotMatch(await hint.innerText(), /sideways/);
  }
  assert.deepEqual(errors, []);
  console.log('Duskwood entry checks passed');
} finally {
  await browser.close();
}
