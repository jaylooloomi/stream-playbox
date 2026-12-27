// Run after npm run build. Compare the same pressure curve with two delivery
// schedules, using a real Chromium pen capture and controlled move samples.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
    });
    await serve(page);
    await page.goto(localURL + '#look=22310-p');
    await page.click('#make');
    await page.click('#coat');
    await page.locator('#tray button').nth(4).click();
    const client = await page.context().newCDPSession(page);
    const capture = () =>
      page.screenshot({ clip: { x: 90, y: 190, width: 210, height: 370 } });
    const clean = await capture();
    const pen = (down) =>
      client.send('Input.dispatchMouseEvent', {
        type: down ? 'mousePressed' : 'mouseReleased',
        pointerType: 'pen',
        button: 'left',
        buttons: down ? 1 : 0,
        x: 195,
        y: down ? 255 : 480,
        force: down ? 0.2 : 0,
        clickCount: 1,
      });
    const resize = async (width, height) => {
      await page.evaluate(() => {
        window.rotated = new Promise(resolve => addEventListener('resize', () => resolve(true), {once:true}));
      });
      await page.setViewportSize({ width, height });
      await page.evaluate(() => window.rotated);
    };
    const rotate = () => resize(844, 390);
    const portrait = () => resize(390, 844);
    await pen(true);
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1, x: 195, y: 400, force: 0.4,
    });
    assert(!clean.equals(await capture()));
    await rotate();
    await portrait();
    await pen(false);
    assert(clean.equals(await capture()), 'Rotation left an unfinished nail stroke');
    async function stroke(batch) {
      await page.evaluate(() => {
        document.addEventListener(
          'pointerdown',
          (e) => (window.penId = e.pointerId),
          { once: true, capture: true },
        );
      });
      await pen(true);
      await page.evaluate((batch) => {
        const canvas = document.querySelector('body > canvas');
        const moves = [
          [245, 310, 0.95],
          [195, 365, 0.15],
          [145, 420, 0.85],
          [195, 480, 0.25],
        ].map(
          ([clientX, clientY, pressure]) =>
            new PointerEvent('pointermove', {
              pointerId: window.penId,
              pointerType: 'pen',
              buttons: 1,
              isPrimary: true,
              clientX,
              clientY,
              pressure,
            }),
        );
        if (batch) {
          const last = moves.at(-1);
          last.getCoalescedEvents = () => (batch === 'endpoint' ? [] : moves);
          canvas.dispatchEvent(last);
        } else {
          for (const move of moves) canvas.dispatchEvent(move);
        }
      }, batch);
      await pen(false);
      const result = await capture();
      assert(!result.equals(clean), 'Missing stroke');
      await page.click('#undo');
      assert((await capture()).equals(clean), 'Undo left paint');
      await page.click('#undo');
      assert(!(await capture()).equals(clean), 'Base coat still present');
      await page.click('#redo');
      assert((await capture()).equals(clean), 'Redo skipped the base coat');
      await page.click('#redo');
      assert((await capture()).equals(result), 'Redo changed the stroke');
      await page.click('#undo');
      return result;
    }
    for (const tool of ['gel', 'liner']) {
      await page.click('[data-tool=' + tool + ']');
      const individual = await stroke(false);
      const batch = await stroke(true);
      const endpoint = await stroke('endpoint');
      assert(
        !endpoint.equals(individual),
        'Curve indistinguishable from chord',
      );
      if (process.env.PEACH_STROKE_SHOTS) {
        const { writeFileSync } = require('node:fs');
        const { join } = require('node:path');
        for (const [name, image] of Object.entries({ endpoint, batch }))
          writeFileSync(
            join(process.env.PEACH_STROKE_SHOTS, tool + '-' + name + '.png'),
            image,
          );
      }
      assert(
        individual.equals(batch),
        tool + ' lost the coalesced pressure curve',
      );
      console.log(tool, 'matched individual delivery and single undo');
    }
    async function quickDrag(move) {
      await pen(true);
      if (move) await client.send('Input.dispatchMouseEvent', {
        type: 'mouseMoved', pointerType: 'pen', buttons: 1,
        x: 195, y: 480, force: 0.2,
      });
      await pen(false);
      const image = await capture();
      await page.click('#undo');
      return image;
    }
    for (const tool of ['gel', 'liner', 'french', 'ribbon', 'pearl']) {
      await page.click('[data-tool=' + tool + ']');
      const normal = await quickDrag(true);
      assert(!normal.equals(clean));
      assert(normal.equals(await quickDrag(false)), tool + ' lost release');
      assert(clean.equals(await capture()), tool + ' undo left marks');
    }
    await page.goto(localURL + '?case=1#look=20310-p');
    await page.click('#make');
    const tray = page.locator('#tray button').first();
    const rect = await tray.boundingBox();
    const grab = () => client.send('Input.dispatchMouseEvent', {
      type: 'mousePressed', pointerType: 'pen', button: 'left', buttons: 1,
      x: rect.x + rect.width / 2, y: rect.y + rect.height / 2, force: 0.2,
    });
    await tray.click();
    assert(await page.isDisabled('#undo'), 'Tapping the tray placed a sticker');
    await grab();
    await pen(false);
    assert(await page.isEnabled('#undo'), 'Fast drop from tray lost the release');
    await page.click('#undo');
    assert(await page.isDisabled('#undo'));
    await page.mouse.click(195, 255);
    const beforeSwitch = await capture();
    await grab();
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1, x: 190, y: 330, force: 0.2,
    });
    assert(await page.isVisible('#preview'));
    const modes = page.locator('header nav button');
    await modes.nth(2).evaluate(button => button.click());
    await pen(false);
    assert(await page.isHidden('#preview'));
    await modes.first().click();
    assert(beforeSwitch.equals(await capture()), 'Switch committed a pending tray drop');
    await grab();
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1, x: 190, y: 330, force: 0.2,
    });
    assert(await page.isVisible('#preview'));
    await page.evaluate(() => window.dispatchEvent(new Event('resize')));
    assert(await page.isVisible('#preview'), 'Same-size resize cancelled the drag');
    await rotate();
    assert(await page.isHidden('#preview'), 'Portrait sticker preview remained after rotation');
    await portrait();
    await pen(false);
    assert(beforeSwitch.equals(await capture()), 'Rotation committed a pending tray drop');
    const sticker = await quickDrag(true);
    assert(sticker.equals(await quickDrag(false)), 'Sticker lost release');
    console.log('Five nail tools and sticker matched release-only input');
    await page.goto(localURL + '?release=1#look=51310-p');
    await page.click('#make');
    const hint = () => page.textContent('#hint');
    const initial = await hint();
    await pen(true);
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1, x: 195, y: 400, force: 0.4,
    });
    assert.notEqual(await hint(), initial);
    await rotate();
    await portrait();
    await pen(false);
    assert.equal(await hint(), initial, 'Rotation committed a partial swipe');
    assert(await page.isDisabled('#undo'));
    await pen(true);
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1,
      x: 195, y: 480, force: 0.4,
    });
    await pen(false);
    const moved = await hint();
    assert.notEqual(moved, initial);
    await page.click('#undo');
    assert.equal(await hint(), initial);
    // A short flick can arrive as down + up with no intervening move.
    await pen(true);
    await pen(false);
    assert.equal(await hint(), moved, 'Lost the final segment at pen release');
    await page.click('#undo');
    assert.equal(await hint(), initial);
    await page.click('#redo');
    assert.equal(await hint(), moved);
    await page.click('#undo');
    await pen(true);
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseMoved', pointerType: 'pen', buttons: 1,
      x: 195, y: 365, force: 0.4,
    });
    assert.notEqual(await hint(), moved);
    await pen(false);
    assert.equal(await hint(), moved, 'Partial move counted twice or dropped');
    await page.click('#undo');
    assert.equal(await hint(), initial);
    await pen(true);
    await client.send('Input.dispatchMouseEvent', {
      type: 'mouseReleased', pointerType: 'pen', button: 'left',
      buttons: 0, x: 195, y: 220, clickCount: 1,
    });
    assert.equal(await hint(), initial);
    await page.click('#redo');
    assert.equal(await hint(), moved, 'Upward release destroyed redo');
    console.log('Film flick matched move + release', moved);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
