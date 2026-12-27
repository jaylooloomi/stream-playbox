const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const p = await browser.newPage({
      viewport: { width: 320, height: 568 },
      hasTouch: true,
      isMobile: true,
    });
    p.setDefaultTimeout(8000);
    await serve(p);
    await p.goto(localURL + '#look=20310-p');
    await p.tap('#make');
    const client = await p.context().newCDPSession(p);
    const touch = (type, x, y) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      });
    const drag = async (x, y, endX, endY) => {
      await touch('touchStart', x, y);
      await touch('touchMove', endX, endY);
      await touch('touchEnd');
    };
    for (const i of [1, 3, 0, 2]) {
      const box = await p.locator('#tray button').nth(i).boundingBox();
      await drag(box.x + box.width / 2, box.y + box.height / 2, 160, 228);
    }
    await p.tap('#choose-layer');
    const list = p.locator('#layer-list button');
    assert.deepEqual(await list.allTextContents(), ['4', '3', '2', '1']);
    if (process.argv.includes('--photos'))
      await p.screenshot({ path: 'docs/peach-studio/layer-list.png' });
    await list.last().tap();
    assert(await p.isEnabled('[data-edit=raise]'));
    await drag(160, 228, 185, 296);
    assert(await p.isEnabled('[data-edit=raise]'));
    if (process.argv.includes('--photos'))
      await p.screenshot({ path: 'docs/peach-studio/layer-moved.png' });
    await p.tap('#undo');
    await p.tap('#choose-layer');
    assert.equal(await list.last().getAttribute('aria-pressed'), 'true');
    await p.keyboard.press('Escape');
    await p.tap('#redo');
    await p.touchscreen.tap(160, 228);
    assert(await p.isDisabled('[data-edit=raise]'));
    await p.tap('#choose-layer');
    assert.equal(await list.first().getAttribute('aria-pressed'), 'true');
    console.log('Covered layer, drag, undo, redo and top hit passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
