const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    for (const [width, height] of [[540,300], [568,320], [844,390]]) {
      const page = await browser.newPage({viewport:{width,height}, isMobile:true, hasTouch:true});
      await serve(page);
      await page.goto(localURL);
      const hint = page.locator('#hint');
      const check = async () => {
        assert(await hint.isVisible());
        assert(await hint.evaluate(node => {
          const r = node.getBoundingClientRect();
          return r.left >= 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth &&
            [...document.querySelectorAll('header button, footer button')].every(button => {
              const b = button.getBoundingClientRect();
              return !b.width || b.right <= r.left || b.left >= r.right || b.bottom <= r.top || b.top >= r.bottom;
            });
        }), 'Hint overlaps controls at ' + width);
      };
      await page.tap('#make');
      await check();
      await page.touchscreen.tap(width / 2, height / 2);
      assert(await hint.isHidden());
      const tabs = page.locator('header nav button');
      await tabs.nth(1).tap();
      await check();
      await page.mouse.move(width / 2, height * .35);
      await page.mouse.down();
      await page.mouse.move(width / 2, height * .6);
      await page.mouse.up();
      await check();
      assert.match(await hint.textContent(), /[1-9]\d?%/);
      await tabs.nth(2).tap();
      for (const tool of ['gel','liner','pearl','ribbon','french']) {
        await page.tap('[data-tool=' + tool + ']');
        await check();
      }
      await page.touchscreen.tap(width / 2, height / 2);
      assert(await hint.isHidden());
      await page.close();
      console.log(width, height, 'manual hints passed');
    }
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
