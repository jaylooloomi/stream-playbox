const { launch, serve, localURL } = require('./peach-browser.cjs');
const assert = require('node:assert/strict');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport: {width: 540, height: 960}, deviceScaleFactor: 3});
    await serve(page);
    await page.addInitScript(() => {
      window.calls = 0;
      const gl = WebGL2RenderingContext.prototype;
      for (const key of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
        const draw = gl[key];
        gl[key] = function (...args) {
          window.calls++;
          return draw.apply(this, args);
        };
      }
      const queue = [];
      window.requestAnimationFrame = callback => queue.push(callback);
      window.frame = () => queue.splice(0).forEach(callback => callback(performance.now()));
    });
    await page.goto(localURL + '?clean=1#look=20310-p');
    const calls = await page.evaluate(() => {
      window.frame();
      return window.calls;
    });
    assert(calls > 0);
    console.log('First render WebGL draw calls', calls);
    const lens = () => page.screenshot({clip:{x:108, y:137, width:101, height:101}});
    const edge = () => page.screenshot({clip:{x:233, y:157, width:50, height:74}});
    const before = await lens();
    const empty = await edge();
    if (process.argv.includes('--photos'))
      await page.screenshot({path: 'docs/peach-studio/lens-detail.png',
        clip: {x: 60, y: 90, width: 210, height: 245}});
    const sticker = Buffer.alloc(17);
    sticker[0] = 2;
    [182, 160, 190, 0].forEach((value,i) => sticker.writeFloatBE(value,1 + 4*i));
    await page.goto('about:blank');
    await page.goto(localURL + '?clean=1#look=20310-p~' + sticker.toString('base64url'));
    await page.evaluate(() => {
      document.getElementById('keep').click();
      window.frame();
    });
    assert(!empty.equals(await edge()), 'Test sticker did not extend past the housing');
    assert(before.equals(await lens()), 'Sticker covered the camera');
    console.log('Oversized sticker stayed behind the camera');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
