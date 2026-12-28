const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(page);
    await page.addInitScript(() => {
      const queue = [];
      window.requestAnimationFrame = cb => queue.push(cb);
      let now = 0;
      window.advance = n => {
        for (let i = 0; i < n; i++) {
          for (const cb of queue.splice(0)) cb(now);
          now += 100;
        }
      };
      const arc = CanvasRenderingContext2D.prototype.arc;
      CanvasRenderingContext2D.prototype.arc = function (...args) {
        if (args[2] === 27 && this.canvas.width === 600) window.pearls++;
        return arc.apply(this, args);
      };
    });
    await page.goto(localURL + '#look=42321-p');
    const click = selector => page.evaluate(s => document.querySelector(s).click(), selector);
    await click('#make');
    await click('[data-tool=pearl]');
    await page.evaluate(() => window.advance(2));
    for (const y of [230, 285, 340])
      for (const x of [155, 205]) await page.mouse.click(x, y);
    await page.mouse.move(155, 285);
    await page.mouse.down();
    await page.mouse.move(180, 310);
    await page.mouse.up();
    await click('#coat');
    await click('#finish');
    await click('#process');
    const count = await page.evaluate(() => {
      window.pearls = 0;
      window.advance(45);
      return window.pearls;
    });
    const slider = page.locator('#steps input');
    assert.equal(await slider.inputValue(), '5');
    const shot = () => page.screenshot({clip:{x:100,y:144,width:160,height:270}});
    const incremental = await shot();
    await page.evaluate(() => {
      const slider = document.querySelector('#steps input');
      slider.dispatchEvent(new Event('input'));
      window.advance(1);
    });
    assert(incremental.equals(await shot()), 'Sequential playback differed from seeking');
    console.log('Pearl draws through five placements:', count);
    assert.equal(count, 5);
    await click('#step-play');
    await page.evaluate(() => window.advance(18));
    assert.equal(await slider.inputValue(), '7');
    assert.match(await page.textContent('#step-name'), /^\u79fb\u52d5\u73cd\u73e0/);
    const moved = await shot();
    await page.evaluate(() => {
      const slider = document.querySelector('#steps input');
      slider.dispatchEvent(new Event('input'));
      window.advance(1);
    });
    assert(moved.equals(await shot()), 'Moving a pearl left its former position visible');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
