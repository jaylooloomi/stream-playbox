// Run against Vite with node scripts/duskwood-dialogs.mjs http://localhost:5173/
import { chromium } from 'playwright';
import assert from 'node:assert/strict';

const base = new URL(process.argv[2]);
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
try {
  const errors = [];
  for (const [width, height] of [
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
    [1082, 968],
    [1440, 900],
  ]) {
    const mobile = width <= 844;
    const p = await browser.newPage({
      viewport: { width, height },
      isMobile: mobile,
      hasTouch: mobile,
    });
    await p.routeWebSocket(/.*/, () => {});
    await p.addInitScript(() => {
      const raf = requestAnimationFrame;
      window.requestAnimationFrame = (cb) =>
        cb.name === 'frame' ? 0 : raf(cb);
    });
    p.on('pageerror', (e) => errors.push(e.message));
    p.setDefaultTimeout(15000);
    const click = (s) => (mobile ? p.tap(s) : p.click(s));
    for (const lang of ['zh-TW', 'en', 'ja', 'ko']) {
      const go = (path) =>
        p.goto(new URL(path + lang, base).href, {
          waitUntil: 'domcontentloaded',
        });
      async function check(id) {
        const d = p.locator('#' + id + '[open]');
        await d.waitFor();
        const issues = await d.evaluate((dialog) => {
          const issues = [];
          const r = dialog.getBoundingClientRect();
          if (
            r.left < 0 ||
            r.top < 0 ||
            r.right > innerWidth + 1 ||
            r.bottom > innerHeight + 1
          )
            issues.push('viewport');
          for (const el of dialog.querySelectorAll('details')) el.open = true;
          for (const el of [dialog, ...dialog.querySelectorAll('.folio')])
            if (el.scrollWidth > el.clientWidth + 1) issues.push('overflow');
          for (const el of dialog.querySelectorAll(
            'button,input,summary,select,a[href]',
          )) {
            if (!el.getClientRects().length || el.disabled) continue;
            el.scrollIntoView({ block: 'center', behavior: 'instant' });
            const b = el.getClientRects()[0];
            const hit = document.elementFromPoint(
              b.x + b.width / 2,
              b.y + b.height / 2,
            );
            if (!el.contains(hit))
              issues.push(
                'covered ' +
                  (el.id || el.textContent.slice(0, 20)) +
                  ' by ' +
                  hit?.tagName,
              );
          }
          for (const el of [dialog, ...dialog.querySelectorAll('.folio')])
            el.scrollTop = 0;
          return issues;
        });
        if (issues.length) errors.push([width, lang, id, issues]);
        if (
          process.env.SHOTS &&
          lang === 'zh-TW' &&
          [390, 1440].includes(width)
        )
          await d.screenshot({
            path: process.env.SHOTS + '/' + id + width + '.png',
          });
        await d.evaluate((el) => el.close());
      }
      await go('duskwood/?lang=');
      for (const id of ['music', 'explore', 'duel', 'about']) {
        await click('[data-panel=' + id + ']');
        await check(id);
      }
      await go('games/duskwood/?mode=cpu&lang=');
      await p.waitForSelector('#step:not(:empty)');
      for (const [op, id] of [
        ['settings', 'options'],
        ['help', 'guide'],
        ['sound', 'mixer'],
      ]) {
        await click('#' + op);
        if (id === 'options') {
          for (const group of ['difficulty', 'quality']) {
            const controls = p.locator('#' + group + ' input');
            for (const control of await controls.all()) {
              if (mobile) await control.tap();
              else await control.click();
              assert(await control.isChecked());
            }
            await controls.last().press('ArrowLeft');
            assert(
              await controls.nth((await controls.count()) - 2).isChecked(),
            );
          }
          const wind = p.locator('#wind');
          if (await wind.isVisible()) {
            const before = await wind.isChecked();
            await click('#wind');
            assert.equal(await wind.isChecked(), !before);
            await click('#wind');
          }
        }
        await check(id);
      }
      await p.evaluate(() => document.querySelector('#qr').click());
      await check('code');
      // Exercise late-game layouts without requiring a completed expedition.
      await p.evaluate(() => document.querySelector('#relic').showModal());
      await check('relic');
      await p.evaluate(() => {
        document.querySelector('#omen').textContent = '↑ 12 · ◉ 6';
        for (const name of [
          '◉ 3 · Moon shield',
          '◉ 3 · Healing spring',
          '◉ 3 · Forest relic',
          'Continue',
        ]) {
          const b = document.createElement('button');
          b.textContent = name;
          document.querySelector('#goods').append(b);
        }
        document.querySelector('#market').showModal();
      });
      await check('market');
      await click('#settings');
      await p.selectOption('#mode', { index: 5 });
      await check('options');
      await go('games/duskwood/?mode=duel&host=1&lang=');
      await p.waitForSelector('#leave');
      await click('#help');
      await p.selectOption('.language-picker', lang === 'en' ? 'ja' : 'en');
      await check('switchLanguage');
    }
    await p.close();
    console.log(width, JSON.stringify(errors.slice(-3)));
  }
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
