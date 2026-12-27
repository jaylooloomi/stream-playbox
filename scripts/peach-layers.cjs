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
        touchPoints: type === 'touchEnd' || type === 'touchCancel' ? [] : [{ x, y }],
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
    const locations = () => list.evaluateAll(buttons => buttons.map(b => b.dataset.location));
    const original = await locations();
    assert.deepEqual(original, Array(4).fill('中央'));
    if (process.argv.includes('--photos'))
      await p.screenshot({ path: 'docs/peach-studio/layer-list.png' });
    await list.last().tap();
    assert(await p.isEnabled('[data-edit=raise]'));
    // Return from another activity without manually picking the layer again.
    const tabs = p.locator('header nav button');
    await tabs.nth(2).tap();
    assert(await tabs.first().evaluate(b => b.classList.contains('draft')));
    await tabs.first().tap();
    assert(await p.isEnabled('[data-edit=raise]'));
    // A system-cancelled drag should not consume the picked bottom layer.
    await touch('touchStart', 160, 228);
    await touch('touchMove', 175, 260);
    await touch('touchCancel');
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
    assert.notEqual((await locations())[3], original[3]);
    console.log('Covered layer, drag, undo, redo and top hit passed');
    const order = () => list.evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-label').slice(5)),
    );
    const before = await order();
    await p.tap('#reorder');
    await list.last().tap();
    await p.keyboard.press('Escape');
    await p.tap('#choose-layer');
    assert.deepEqual(await order(), before);
    await p.tap('#reorder');
    await list.last().tap();
    if (process.argv.includes('--photos'))
      await p.screenshot({ path: 'docs/peach-studio/reorder.png' });
    await list.nth(1).tap();
    const after = [before[0], before[3], before[1], before[2]];
    await p.tap('#choose-layer');
    assert.deepEqual(await order(), after);
    assert.equal(await list.nth(1).getAttribute('aria-pressed'), 'true');
    await p.keyboard.press('Escape');
    await p.tap('#undo');
    await p.tap('#choose-layer');
    assert.deepEqual(await order(), before);
    await p.keyboard.press('Escape');
    await p.tap('#redo');
    await p.tap('#finish');
    await p.tap('#share-case');
    const shared = await p.inputValue('#link');
    const guest = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(guest);
    await guest.goto(shared);
    await guest.click('#make');
    await guest.click('#choose-layer');
    const received = await guest.locator('#layer-list button').evaluateAll((buttons) =>
      buttons.map((button) => button.getAttribute('aria-label').slice(5)),
    );
    assert.deepEqual(received, after);
    await p.keyboard.press('Escape');
    await guest.keyboard.press('Escape');
    const tray = guest.locator('#tray button').nth(1);
    const box = await tray.boundingBox();
    await guest.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await guest.mouse.down();
    await guest.mouse.move(180, 230, {steps: 5});
    await guest.mouse.up();
    await guest.click('#choose-layer');
    const labels = await guest.locator('#layer-list button').evaluateAll(buttons =>
      buttons.map(b => b.getAttribute('aria-label').split('，')));
    assert.equal(labels.length, 5);
    assert.equal(labels[0][1], labels[2][1]);
    assert.notEqual(labels[0][2], labels[2][2]);
    await guest.keyboard.press('Escape');
    await guest.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
    await guest.mouse.down();
    await guest.mouse.move(162, 230, {steps: 5});
    await guest.mouse.up();
    await guest.click('#choose-layer');
    const twins = await guest.locator('#layer-list button').evaluateAll(buttons =>
      buttons.slice(0, 2).map(b => b.getAttribute('aria-label').split('，')));
    assert.deepEqual(twins[0].slice(1, 3), twins[1].slice(1, 3));
    assert.match(twins[0][3], /距左/);
    assert.notEqual(twins[0][3], twins[1][3]);
    if (process.argv.includes('--photos'))
      await guest.screenshot({path: 'docs/peach-studio/layer-twins.png'});
    await guest.locator('#layer-list button').nth(1).click();
    await guest.mouse.move(180, 230);
    await guest.mouse.down();
    await guest.mouse.move(220, 320, {steps: 5});
    await guest.mouse.up();
    await guest.click('#choose-layer');
    const moved = await guest.locator('#layer-list button').evaluateAll(buttons =>
      buttons.slice(0, 2).map(b => b.getAttribute('aria-label').split('，')));
    assert.deepEqual(moved[0], twins[0]);
    assert.notEqual(moved[1][3], twins[1][3]);
    console.log('Exact depth, cancel, undo, redo and shared order passed');
    // Repeat a valid 17-byte sticker record up to the sharing limit.
    const [recipe, layers] = shared.split('~');
    const [count, encoded] = layers.split('.');
    const payload = Buffer.from(encoded, 'base64url');
    assert.equal(payload.length, Number(count) * 17);
    const record = payload.subarray(0, 17);
    const dense = Buffer.concat(Array(80).fill(record)).toString('base64url');
    const crowded = await browser.newPage({ viewport: {width: 320, height: 568} });
    await serve(crowded);
    await crowded.goto(recipe + '~80.' + dense);
    await crowded.click('#make');
    const openList = () => crowded.evaluate(() => {
      const start = performance.now();
      document.querySelector('#choose-layer').click();
      const list = document.querySelector('#layer-list');
      const bounds = list.getBoundingClientRect();
      const selected = list.querySelector('[aria-pressed=true]')?.getBoundingClientRect();
      return { count: list.childElementCount, elapsed: performance.now() - start,
        visible: !!selected && selected.top >= bounds.top && selected.bottom <= bounds.bottom };
    });
    const first = await openList();
    assert.equal(first.count, 80);
    await crowded.locator('#layer-list button').last().click();
    const reopened = await openList();
    console.log({first, reopened});
    assert(reopened.visible, 'Bottom layer lost on reopen');
    assert.equal(await crowded.locator('#layer-list button').last().getAttribute('aria-pressed'), 'true');
    await crowded.setViewportSize({width: 568, height: 320});
    await crowded.keyboard.press('Escape');
    assert((await openList()).visible, 'Bottom layer lost in landscape');
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
