import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
});
try {
  const p = await browser.newPage();
  const errors = [];
  p.on('pageerror', (e) => errors.push(e.message));
  for (const [width, height, lang] of [
    [1082, 968, 'zh-TW'],
    [320, 568, 'en'],
    [390, 844, 'ja'],
    [844, 390, 'ko'],
  ]) {
    await p.setViewportSize({ width, height });
    await p.goto(new URL('duskwood/?lang=' + lang, process.argv[2]).href);
    await p.click('[data-panel=music]');
    const panel = p.locator('#music');
    assert(await panel.evaluate((d) => d.scrollWidth <= d.clientWidth));
    assert.equal(await panel.locator('[data-song]').count(), 5);
    for (const id of ['D', 'A', 'B', 'C', 'E']) {
      const row = panel.locator('[data-song="' + id + '"]');
      await row.click();
      await p.waitForFunction((id) => {
        const a = document.querySelector('audio');
        return (
          a.currentSrc.endsWith('/' + id + '.mp3') &&
          !a.paused &&
          a.currentTime > 0
        );
      }, id);
      assert.equal(await row.getAttribute('aria-pressed'), 'true');
      if (id === 'D') {
        await row.click();
        assert(await panel.locator('audio').evaluate((a) => a.paused));
        await panel.locator('input').press('End');
        assert(
          await panel
            .locator('audio')
            .evaluate((a) => a.currentTime > a.duration * 0.9),
        );
      }
    }
    await p.keyboard.press('Escape');
    await p.waitForFunction(() => document.querySelector('audio').paused);
    console.log(lang, 'passed');
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
