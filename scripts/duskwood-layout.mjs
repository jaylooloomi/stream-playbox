import { chromium } from 'playwright';
import assert from 'node:assert/strict';
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--enable-unsafe-swiftshader'],
});
const failures = [];
try {
  const page = await browser.newPage();
  page.on('pageerror', (e) => failures.push(e.message));
  await page.addInitScript(() => {
    const raf = window.requestAnimationFrame;
    window.requestAnimationFrame = (cb) => (cb.name === 'frame' ? 0 : raf(cb));
  });
  await page.routeWebSocket(/.*/, () => {});
  for (const lang of ['zh-TW', 'en', 'ja', 'ko']) {
    await page.goto(
      new URL('games/duskwood/?mode=cpu&lang=' + lang, process.argv[2]).href,
    );
    await page.waitForSelector('#step:not(:empty)');
    for (const [width, height] of [
      [1082, 968],
      [960, 600],
      [1366, 768],
      [667, 375],
      [412, 915],
      [1081, 760],
      [1024, 768],
      [1280, 720],
      [1920, 1080],
      [768, 1024],
      [390, 844],
      [320, 568],
      [844, 390],
      [568, 320],
    ]) {
      await page.setViewportSize({ width, height });
      const problems = await page.evaluate(async () => {
        await new Promise((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(resolve)),
        );
        const { anchor } = await import(
          performance
            .getEntriesByType('resource')
            .find((e) => e.name.includes('/duskwood/scene.js')).name
        );
        const corner = document.createElement('div');
        anchor(corner, 62, 0.09);
        const near = parseFloat(corner.style.top);
        const problems = [];
        const $ = (id) => document.getElementById(id);
        const visible = (el) => el.getClientRects().length > 0;
        function check(s, selectors) {
          const list = [...document.querySelectorAll(selectors)].filter(
            visible,
          );
          for (const [i, el] of list.entries()) {
            const a = el.getBoundingClientRect();
            const name = el.id || el.className || el.tagName;
            if (
              a.left < -0.5 ||
              a.right > innerWidth + 0.5 ||
              a.top < -0.5 ||
              a.bottom > innerHeight + 0.5
            )
              problems.push(s + ' bounds ' + name);
            for (const other of list.slice(i + 1)) {
              const b = other.getBoundingClientRect();
              if (
                Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 &&
                Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1
              )
                problems.push(
                  s +
                    ' overlap ' +
                    name +
                    ' ' +
                    (other.id || other.className || other.tagName),
                );
            }
          }
        }
        for (let i = 0; i < 6; i++) {
          $('mode').selectedIndex = i;
          $('mode').dispatchEvent(new Event('change'));
          if (i === 4) $('rune').hidden = false;
          check(
            i,
            '.brand,header>div,.banner,#rune,#world,#hp,#turn,#event,#note,#pick,#step,#brush,#toss,#throw,#budget',
          );
          if (
            near + 6 >
            document.querySelector('footer').getBoundingClientRect().top
          )
            problems.push(
              i +
                ' near ' +
                Math.round(near) +
                ' footer ' +
                Math.round(
                  document.querySelector('footer').getBoundingClientRect().top,
                ),
            );
          if (i === 5) {
            for (const name of ['guide', 'mixer', 'options']) {
              $(name).showModal();
              if ($(name).scrollWidth > $(name).clientWidth + 1)
                problems.push(name + ' overflow');
              $(name).close();
            }
          }
          if (i === 2) {
            $('network').hidden = false;
            $('roomStatus').textContent = '● Frostmoon · Your turn';
            $('leave').hidden = false;
            check('room', '.brand,header>div,.banner,#network');
            $('network').hidden = true;
            $('leave').hidden = true;
          }
        }
        return [...new Set(problems)];
      });
      if (problems.length) failures.push([lang, width, problems]);
    }
  }
  console.log(JSON.stringify(failures));
  assert.equal(failures.length, 0);
} finally {
  await browser.close();
}
