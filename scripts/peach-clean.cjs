// Verify that presentation framing is reversible while editing each craft.
const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const portrait = { width: 360, height: 640 };
    const p = await browser.newPage({ viewport: portrait, hasTouch: true });
    await serve(p);
    const shot = async () => {
      await p.evaluate(
        () =>
          new Promise((resolve) =>
            requestAnimationFrame(() => requestAnimationFrame(() => resolve())),
          ),
      );
      // Exclude the controls, whose text antialiasing changes after rotation.
      return p.screenshot({
        style: 'header, footer, aside { visibility: hidden !important; }',
      });
    };
    for (const mode of [0, 1, 2]) {
      await p.goto(localURL + '?clean=1#look=2' + mode + '310-p');
      await p.waitForSelector('body.clean > canvas');
      await p.keyboard.press('Space');
      await p.keyboard.press('m');
      await p.tap('#effects');
      await p.waitForSelector('#effects[aria-pressed=true]');
      await p.keyboard.press('Escape');
      await p.keyboard.press('Shift+m');
      await p.waitForSelector('#effects[aria-pressed=false]', {state:'attached'});
      assert.equal(await p.locator('dialog[open]').count(), 0);
      assert.equal(await p.locator('body.clean').count(), 1);
      await p.keyboard.press('Space');
      await p.touchscreen.tap(180, 320);
      await p.tap('#make');
      await p.mouse.move(180, 205);
      await p.mouse.down();
      await p.keyboard.press('m');
      assert.equal(await p.locator('#mixer[open]').count(), 0);
      await p.mouse.move(180, 280, { steps: 3 });
      await p.keyboard.press('Control+z');
      await p.keyboard.press('h');
      assert(await p.isVisible('#undo'), 'Camera moved during a gesture');
      await p.mouse.up();
      await p.waitForSelector('#undo:enabled');
      const editing = await shot();
      for (const [undo, redo] of [
        ['Control+z', 'Control+y'],
        ['Control+z', 'Control+Shift+z'],
        ['Meta+z', 'Meta+Shift+z'],
      ]) {
        await p.keyboard.press(undo);
        assert(await p.isDisabled('#undo'), undo);
        assert(await p.isEnabled('#redo'));
        assert(!editing.equals(await shot()), 'Undo did not change work');
        await p.keyboard.press(redo);
        assert(editing.equals(await shot()), redo);
      }
      await p.tap('#sound');
      await p.waitForSelector('#mixer[open]');
      await p.keyboard.press('Control+z');
      await p.keyboard.press('Escape');
      assert(await p.isEnabled('#undo'), 'Dialog allowed an undo');
      await p.tap('#fresh');
      await p.waitForSelector('#draft-choice[open]');
      await p.tap('#draft-choice [value=resume]');
      assert(editing.equals(await shot()), 'Changing designs erased work');
      await p.keyboard.press('h');
      assert(await p.isHidden('footer'));
      const clean = await shot();
      await p.keyboard.press('m');
      await p.waitForSelector('#mixer[open]');
      await p.keyboard.press('Escape');
      assert(clean.equals(await shot()), 'Mixer changed clean framing');
      await p.keyboard.press('Meta+z');
      await p.setViewportSize({ width: 800, height: 450 });
      await shot();
      await p.setViewportSize(portrait);
      assert(clean.equals(await shot()), 'Rotation changed clean framing');
      await p.touchscreen.tap(180, 320);
      assert(await p.isVisible('#undo'));
      assert(editing.equals(await shot()), 'Tap changed work or framing');
      await p.tap('#undo');
      assert(await p.isDisabled('#undo'), 'Unexpected extra action');
      await p.tap('#fresh');
      await p.tap('#draft-choice [value=cancel]');
      await p.keyboard.press('Control+y');
      assert(editing.equals(await shot()), 'Cancelled switch lost redo');
      await p.tap('#fresh');
      await p.tap('#draft-choice [value=replace]');
      await p.waitForSelector('#undo:disabled');
      assert(await p.isDisabled('#redo'), 'Replacement kept old history');
      console.log('Clean view, rotation, restore and undo passed', mode);
      await p.goto('about:blank');
    }
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
