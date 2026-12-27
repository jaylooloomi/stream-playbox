const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: {width: 320, height: 568}, hasTouch: true, isMobile: true,
    });
    page.setDefaultTimeout(9000);
    await serve(page);
    await page.goto(localURL + '#look=42323-p');
    const tap = id => page.tap('#' + id);
    const art = () => page.screenshot({clip: {x: 96, y: 145, width: 128, height: 240}});
    const step = index => page.waitForFunction(n =>
      document.querySelector('#steps input').valueAsNumber === n, index);
    const opacity = () => page.locator('#steps').evaluate(d => getComputedStyle(d).opacity);
    await tap('make');
    await tap('gradient');
    await page.locator('.bases button').nth(13).tap();
    await page.tap('[data-tool=liner]');
    await page.mouse.move(132, 187);
    await page.mouse.down();
    await page.mouse.move(188, 251, {steps: 30});
    await page.mouse.up();
    await tap('finish');
    await page.waitForTimeout(1700);
    const final = await art();
    await tap('process');
    await tap('step-loop');
    await page.focus('#step-loop');
    await page.keyboard.press('h');
    await page.keyboard.press('Enter');
    assert.equal(await page.getAttribute('#step-loop', 'aria-pressed'), 'true',
      'Enter toggled a hidden loop button');
    assert.equal(await opacity(), '0');
    await step(1);
    await page.waitForTimeout(520);
    await page.keyboard.press('Space');
    const mid = await art();
    assert(!mid.equals(final));
    if (process.argv.includes('--photo')) {
      await page.screenshot({path: 'docs/peach-studio/replay-brush.png'});
    }
    await page.waitForTimeout(300);
    assert(mid.equals(await art()), 'Brush moved while paused');
    await page.keyboard.press('Space');
    for (let i = 0; i < 3; i++) {
      await step(2);
      await page.waitForTimeout(200);
      assert(final.equals(await art()), 'Final image changed on cycle ' + i);
      if (!i) {
        await page.keyboard.press('Space');
        await page.waitForTimeout(2300);
        assert.equal(await page.inputValue('#steps input'), '2');
        assert.equal(await page.textContent('#step-play'), '繼續');
        await page.keyboard.press('Space');
        await page.waitForTimeout(350);
        assert.equal(await page.inputValue('#steps input'), '2', 'Resume skipped the final hold');
        assert(final.equals(await art()), 'Resume cleared the finished design');
      }
      await step(0);
      await page.waitForTimeout(100);
      assert(!final.equals(await art()));
    }
    await page.touchscreen.tap(160, 225);
    assert.equal(await opacity(), '1');
    await page.locator('#steps input').fill('2');
    assert.equal(await page.textContent('#step-play'), '重播');
    await tap('step-play');
    assert.equal(await page.inputValue('#steps input'), '0', 'Manual replay waited for a hold');
    await tap('step-loop');
    await step(2);
    await page.waitForTimeout(2200);
    assert.equal(await page.textContent('#step-play'), '重播');
    await page.touchscreen.tap(160, 220);
    assert.equal(await opacity(), '0');
    await page.keyboard.press('Escape');
    assert.equal(await opacity(), '1');
    await tap('step-end');
    assert(final.equals(await art()));
    console.log('Three exact loops, clean pause, touch restore, stop and exit passed');
    await tap('share-case');
    const normal = await page.inputValue('#link');
    await page.selectOption('#link-mode', 'loop');
    const live = await page.inputValue('#link');
    assert.equal(live, localURL + '?process=1&hold=5' + new URL(normal).hash);
    await page.addInitScript(() => {
      window.brushSounds = 0;
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...args) {
        if (this.buffer?.duration === 0.25) window.brushSounds++;
        return start.apply(this, args);
      };
    });
    await page.goto(live);
    await step(1);
    assert.equal(await opacity(), '0');
    await page.keyboard.press('Home');
    assert.equal(await page.inputValue('#steps input'), '1', 'Hidden slider rewound the replay');
    await page.keyboard.press('Tab');
    assert.equal(await opacity(), '1');
    assert(await page.locator('#steps input').evaluate(el => el === document.activeElement));
    await page.keyboard.press('h');
    await step(2);
    await page.keyboard.press('m');
    await tap('effects');
    await page.waitForSelector('#effects[aria-pressed=true]');
    await tap('done');
    assert.equal(await opacity(), '0');
    await page.waitForTimeout(3000);
    assert.equal(await page.inputValue('#steps input'), '2');
    await step(0);
    await page.waitForFunction(() => window.brushSounds > 0);
    await page.keyboard.press('Space');
    const count = await page.evaluate(() => window.brushSounds);
    await page.waitForTimeout(400);
    assert.equal(await page.evaluate(() => window.brushSounds), count);
    await page.keyboard.press('h');
    assert.equal(await page.getAttribute('#step-sound', 'aria-pressed'), 'true');
    await tap('step-sound');
    await tap('mute');
    await tap('done');
    assert.equal(await page.getAttribute('#step-sound', 'aria-pressed'), 'false');
    await tap('step-end');
    await tap('revise');
    await tap('undo');
    assert(await page.isEnabled('#redo'));
    await page.emulateMedia({reducedMotion: 'reduce'});
    await page.reload();
    await page.waitForSelector('#steps[open]');
    assert.equal(await opacity(), '1');
    assert.equal(await page.textContent('#step-play'), '播放');
    assert.equal(await page.getAttribute('#step-loop', 'aria-pressed'), 'true');
    console.log('Shared process loop, hold, return to editing and reduced motion passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
