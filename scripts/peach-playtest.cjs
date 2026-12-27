// npm run build, then node scripts/peach-playtest.cjs with Playwright available.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');
const portrait = { width: 360, height: 640 };
const landscape = { width: 740, height: 360 };

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: portrait,
      hasTouch: true,
      isMobile: true,
    });
    const errors = [];
    page.on('pageerror', (err) => errors.push(err.message));
    page.on('console', (msg) => {
      if (msg.type() === 'error' || msg.text().includes('INVALID_OPERATION'))
        errors.push(msg.text());
    });
    page.setDefaultTimeout(15000);
    await serve(page);
    await page.goto(localURL);
    const client = await page.context().newCDPSession(page);
    const tap = (selector) => page.locator(selector).tap();
    const touch = (type, x, y) =>
      client.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
      });
    async function drag(x, y, toX, toY) {
      await touch('touchStart', x, y);
      for (let i = 1; i <= 4; i++)
        await touch(
          'touchMove',
          x + ((toX - x) * i) / 4,
          y + ((toY - y) * i) / 4,
        );
      await touch('touchEnd');
    }
    async function photo() {
      const download = page.waitForEvent('download');
      await tap('#save');
      const png = await readFile(await (await download).path());
      assert.equal(png.readUInt32BE(16), 1080);
      assert.equal(png.readUInt32BE(20), 1920);
      return png;
    }
    async function compare(mode) {
      await tap('#compare');
      await page.waitForSelector('#pair[open]');
      const original = page.viewportSize();
      await tap('#enlarge');
      for (const size of [portrait, landscape]) {
        await page.setViewportSize(size);
        await page.waitForFunction((w) => innerWidth === w, size.width);
        const [a, b] = await page
          .locator('#duo canvas')
          .evaluateAll((canvases) =>
            canvases.map((canvas) => canvas.getBoundingClientRect().toJSON()),
          );
        assert(a.width === b.width && a.height === b.height);
        assert(
          a.x >= 0 &&
            a.y >= 0 &&
            b.right <= size.width &&
            b.bottom <= size.height,
        );
        assert(size === portrait ? a.bottom < b.top : a.right < b.left);
        assert(await page.isHidden('#pair-save'));
        assert.equal(await page.locator('#pair form button:visible').count(), 0);
        const bounds = await page.locator('#pair').boundingBox();
        assert.equal(bounds.width, size.width);
        assert.equal(bounds.height, size.height);
      }
      await page.keyboard.press('Escape');
      await page.waitForSelector('#pair-save');
      if (mode === 2) {
        const card = page.waitForEvent('download');
        await tap('#card-a');
        assert((await card).suggestedFilename().includes('Palette-A-'));
      } else {
        await tap('#share-a');
        assert((await page.inputValue('#link')).includes('#look='));
        await tap('#invite form button:last-child');
      }
      assert(await page.isVisible('#pair[open]'));
      await page.keyboard.press('h');
      await tap('#duo');
      await tap('#pair > canvas');
      await page.keyboard.press('h');
      await page.setViewportSize(original);
      const download = page.waitForEvent('download');
      await tap('#pair-save');
      const png = await readFile(await (await download).path());
      assert.equal(png.readUInt32BE(16), 1440);
      assert.equal(png.readUInt32BE(20), 1460);
      const different = await page.evaluate(() => {
        const ctx = document.querySelector('#pair canvas').getContext('2d');
        const a = ctx.getImageData(110, 350, 510, 760).data;
        const b = ctx.getImageData(802, 350, 510, 760).data;
        return a.some((value, i) => Math.abs(value - b[i]) > 16);
      });
      assert(different, 'Both sides of the comparison show the same work');
      const pictures = () =>
        page
          .locator('#duo canvas')
          .evaluateAll((nodes) => nodes.map((node) => node.toDataURL()));
      const before = await pictures();
      for (const side of ['A', 'B']) {
        await tap(side === 'A' ? '#pair [value=edit-a]' : '#pair [value=edit]');
        await page.waitForSelector('#edit');
        assert.equal(await page.textContent('#finish'), '完成 ' + side);
        if (mode === 1) {
          await drag(180, 115, 180, 550);
        } else {
          await tap('#undo');
          await tap('#redo');
          await tap('#finish');
        }
        await tap('#compare');
        await page.waitForSelector('#pair[open]');
        const after = await pictures();
        const driftA = await photoDrift(page, before[0], after[0]);
        assert(driftA <= 1, 'A changed by ' + driftA + ' while returning to ' + side);
        const driftB = await photoDrift(page, before[1], after[1]);
        assert(driftB <= 1, 'B changed by ' + driftB + ' while returning to ' + side);
      }
      await tap('#pair [value=clear]');
      await page.waitForFunction(
        () => document.querySelector('#compare').textContent === '留作 A',
      );
    }
    await tap('#make');
    assert(await page.isVisible('#hint'));
    assert.match(await page.textContent('#hint'), /兩側/);
    await page.setViewportSize({ width: 390, height: 844 });
    await drag(30, 440, 192, 370);
    assert(await page.isEnabled('#finish'), 'Portrait left sheet');
    assert(await page.isHidden('#hint'));
    await tap('#undo');
    assert(await page.isVisible('#hint'));
    assert(await page.isDisabled('#finish'));
    await drag(360, 258, 200, 410);
    assert(await page.isEnabled('#finish'), 'Portrait right sheet');
    await tap('#undo');
    assert(await page.isDisabled('#finish'));
    await page.setViewportSize({ width: 1280, height: 900 });
    await page.waitForFunction(() => innerWidth === 1280);
    await page.mouse.move(296, 422);
    assert.equal(
      await page.locator('body > canvas').evaluate((c) => c.style.cursor),
      'grab',
    );
    await drag(296, 422, 401, 413);
    assert(
      await page.isDisabled('#finish'),
      'A sticker dropped on the desk should not count',
    );
    await touch('touchStart', 296, 422);
    await touch('touchMove', 615, 415);
    await page.waitForSelector('#preview');
    await client.send('Input.dispatchTouchEvent', {
      type: 'touchCancel',
      touchPoints: [],
    });
    await page.waitForSelector('#preview', { state: 'detached' });
    assert(await page.isDisabled('#finish'));
    await drag(296, 422, 640, 410);
    assert(await page.isEnabled('#finish'));
    assert.equal(
      await page.getAttribute('#tray [aria-pressed=true]', 'aria-label'),
      '小熊',
    );
    await tap('#undo');
    assert(await page.isDisabled('#finish'));
    await page.touchscreen.tap(945, 149);
    assert.equal(
      await page.getAttribute('#tray [aria-pressed=true]', 'aria-label'),
      '小花',
    );
    await page.setViewportSize(portrait);
    await page.waitForFunction(() => innerWidth === 360);
    console.log('Both desk cards, cancelled drag, missed drop and undo passed');
    const labels = new Set();
    for (let i = 0; i < 3; i++) {
      await page.locator('#packs button').nth(i).tap();
      for (const label of await page
        .locator('#tray button')
        .evaluateAll((nodes) => nodes.map((n) => n.getAttribute('aria-label'))))
        labels.add(label);
    }
    assert.equal(labels.size, 24);
    const sticker = page.locator('#tray button').nth(4);
    const box = await sticker.boundingBox();
    await drag(box.x + box.width / 2, box.y + box.height / 2, 180, 270);
    assert.equal(await sticker.getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('#preview').count(), 0);
    await tap('[data-edit=larger]');
    await page.locator('#packs button').nth(1).tap();
    await page.setViewportSize({ width: 568, height: 320 });
    assert(await page.isHidden('#paper'));
    for (const button of await page
      .locator('#tray button, #packs button, #case-tools button, #edit button:not(#paper)')
      .all()) {
      const rect = await button.boundingBox();
      assert(rect && rect.y >= 0 && rect.y + rect.height <= 320);
      if (await button.isEnabled()) await button.tap({ trial: true });
    }
    await page.setViewportSize(portrait);
    await drag(180, 270, 210, 344);
    await tap('[data-edit=remove]');
    assert(await page.isDisabled('#finish'));
    await tap('#undo');
    await tap('#redo');
    await tap('#undo');
    await tap('#finish');
    async function verifyRestoration() {
      const before = await photo();
      await page.setViewportSize(landscape);
      assert(before.equals(await photo()), 'Rotation changed exported artwork');
      await page.setViewportSize(portrait);
      await page.evaluate(
        () =>
          new Promise((resolve, reject) => {
            const canvas = document.querySelector('body > canvas');
            const ext = canvas
              .getContext('webgl2')
              .getExtension('WEBGL_lose_context');
            const timer = setTimeout(
              () => reject(Error('WebGL restore timed out')),
              12000,
            );
            canvas.addEventListener(
              'webglcontextlost',
              () => setTimeout(() => ext.restoreContext(), 200),
              { once: true },
            );
            canvas.addEventListener(
              'webglcontextrestored',
              () => {
                clearTimeout(timer);
                requestAnimationFrame(() => resolve());
              },
              { once: true },
            );
            ext.loseContext();
          }),
      );
      assert(
        before.equals(await photo()),
        'Saved photo changed after WebGL restoration',
      );
    }
    await verifyRestoration();
    await tap('#compare');
    await page.setViewportSize(landscape);
    await tap('#theme');
    await tap('#finish');
    await compare(0);
    console.log('Case, WebGL recovery and landscape comparison passed');

    await page.setViewportSize(portrait);
    await page.waitForFunction(() => innerWidth === 360 && innerHeight === 640);
    await page.locator('header button').nth(1).tap();
    await page.touchscreen.tap(4, 530);
    assert(await page.isDisabled('#finish'));
    const glass = () =>
      page.screenshot({ clip: { x: 105, y: 157, width: 150, height: 280 } });
    const loose = await glass();
    const cancelStroke = async () => {
      await touch('touchStart', 180, 225);
      await touch('touchMove', 180, 310);
      await client.send('Input.dispatchTouchEvent', {
        type: 'touchCancel',
        touchPoints: [],
      });
    };
    await cancelStroke();
    assert((await glass()).equals(loose), 'Interrupted swipe changed film');
    assert(await page.isDisabled('#undo'), 'Cancelled swipe added history');
    await drag(130, 130, 130, 320);
    const half = await glass();
    assert(!loose.equals(half), 'Blade did not move');
    assert(half.equals(await glass()), 'Film moved after release');
    const tab = (i) => page.locator('header button').nth(i).tap();
    await tab(2);
    assert(await page.isVisible('#hint'));
    assert.match(await page.textContent('#hint'), /打底/);
    await tap('#coat');
    assert(await page.isHidden('#hint'));
    const draftNail = await glass();
    await tab(0);
    await page.touchscreen.tap(180, 270);
    await tap('#theme');
    const draftCase = await glass();
    await tap('#watch');
    const prompt = '#draft-choice';
    await tap('#make');
    await page.waitForSelector(prompt);
    await page.keyboard.press('Escape');
    await page.waitForSelector(prompt, { state: 'hidden' });
    await page.touchscreen.tap(180, 270);
    await tap(prompt + ' [value=cancel]');
    assert(await page.isVisible('#make'));
    await tap('#make');
    await tap(prompt + ' [value=resume]');
    await page.waitForSelector('#edit');
    assert(draftCase.equals(await glass()), 'Resume did not recover draft');
    await tap('#watch');
    await tap('#keep');
    await tab(0);
    assert(draftCase.equals(await glass()), 'Viewing autoplay erased a draft');
    await tab(1);
    assert.equal(await page.locator('header .draft').count(), 2);
    assert(half.equals(await glass()), 'Film position changed on return');
    await tab(0);
    assert(draftCase.equals(await glass()), 'Case changed on return');
    await tap('#undo');
    await tap('#undo');
    assert(await page.isDisabled('#finish'));
    await tab(2);
    assert(draftNail.equals(await glass()), 'Nail changed on return');
    await tap('#undo');
    assert(await page.isDisabled('#finish'));
    await tab(0);
    await tap('#redo');
    await tap('#watch');
    await tap('#make');
    await tap(prompt + ' [value=replace]');
    await page.waitForSelector('#edit');
    assert(await page.isDisabled('#undo'));
    assert(await page.isDisabled('#finish'));
    assert(await page.isDisabled('#redo'));
    assert.equal(await page.locator('header .draft').count(), 2);
    await tab(1);
    console.log('All three drafts survived switching with undo history');
    await tap('#undo');
    assert(
      loose.equals(await glass()),
      'Undo did not restore the film and bubbles',
    );
    assert((await page.textContent('#hint')).endsWith(' 0%'));
    await cancelStroke();
    await drag(180, 320, 180, 200);
    await tap('#redo');
    assert(half.equals(await glass()), 'Redo lost blade angle or bubbles');
    await tap('#undo');
    // A quick push, return and short diagonal push can arrive as one move.
    const path = [[135, 310], [160, 210], [215, 260]];
    await touch('touchStart', 180, 150);
    for (const [x, y] of path) await touch('touchMove', x, y);
    await touch('touchEnd');
    const folded = await glass();
    const progress = await page.textContent('#hint');
    await tap('#undo');
    await touch('touchStart', 180, 150);
    await page.evaluate((points) => {
      window.addEventListener('pointermove', (event) => {
        Object.defineProperty(event, 'getCoalescedEvents', {
          value: () => points.map(([clientX, clientY]) =>
            new PointerEvent('pointermove', { clientX, clientY })),
        });
      }, { capture: true, once: true });
    }, path);
    await touch('touchMove', 215, 260);
    await touch('touchEnd');
    assert.equal(await page.textContent('#hint'), progress, 'Batched film travel');
    assert(folded.equals(await glass()), 'Batched blade or bubbles diverged');
    await tap('#undo');
    assert(loose.equals(await glass()), 'Batched swipe should undo once');
    for (let i = 0; i < 2; i++) {
      await drag(180, 115, 180, 550);
      await page.waitForSelector('#result:not([hidden])');
      if (i === 0) await tap('#compare');
    }
    await compare(1);
    console.log('Film progress, undo and comparison passed');

    await page.locator('header button').nth(2).tap();
    await tap('#redo');
    assert(draftNail.equals(await glass()), 'Draft lost redo for base coat');
    await tap('#undo');
    await tap('#coat');
    assert(await page.isDisabled('#redo'));
    await page.locator('#tray button').nth(4).tap();
    const painted = await glass();
    await cancelStroke();
    assert((await glass()).equals(painted), 'Interrupted brush left a mark');
    async function pen(type, y, force) {
      await client.send('Input.dispatchMouseEvent', {
        type,
        x: 180,
        y,
        pointerType: 'pen',
        force,
        button: type === 'mouseMoved' ? 'none' : 'left',
        buttons: type === 'mouseReleased' ? 0 : 1,
        clickCount: 1,
      });
    }
    await pen('mousePressed', 205, 0.04);
    for (let i = 1; i <= 12; i++)
      await pen('mouseMoved', 205 + i * 10, 0.04 + i * 0.08);
    await pen('mouseReleased', 325, 0);
    const stroke = await glass();
    const widths = await page.evaluate(async (data) => {
      const bitmap = await createImageBitmap(
        new Blob([data], { type: 'image/png' }),
      );
      const c = new OffscreenCanvas(bitmap.width, bitmap.height).getContext(
        '2d',
      );
      c.drawImage(bitmap, 0, 0);
      return [220, 312].map((y) => {
        const pixels = c.getImageData(45, y - 157, 60, 1).data;
        let count = 0;
        for (let i = 0; i < pixels.length; i += 4)
          if (pixels[i + 2] > pixels[i] + 35) count++;
        return count;
      });
    }, new Uint8Array(stroke));
    console.log('Pen stroke widths in pixels', widths);
    assert(widths[0] > 0 && widths[1] > widths[0] * 1.3);
    await page.touchscreen.tap(155, 265);
    await tap('#undo');
    assert(stroke.equals(await glass()), 'Undo altered pen pressure');
    await tap('#undo');
    await cancelStroke();
    await tap('#redo');
    assert(stroke.equals(await glass()), 'Redo altered pen pressure');
    await tap('#undo');
    await tap('[data-tool=french]');
    await page.locator('#tray button').nth(7).tap();
    const beforeTip = await glass();
    await drag(180, 220, 12, 255);
    assert((await glass()).equals(beforeTip), 'Outside tip changed artwork');
    assert(await page.isEnabled('#redo'), 'Cancelled tip lost redo');
    await touch('touchStart', 180, 280);
    const deepTip = await glass();
    await touch('touchMove', 180, 220);
    const shallowTip = await glass();
    assert(!deepTip.equals(shallowTip), 'Tip depth did not follow drag');
    await touch('touchEnd');
    await tap('#undo');
    assert((await glass()).equals(beforeTip), 'Tip left a trail after undo');
    await page.touchscreen.tap(180, 220);
    assert((await glass()).equals(shallowTip), 'Tip preview differs from tap');
    assert(await page.isDisabled('#redo'), 'New artwork kept stale redo');
    await tap('[data-tool=pearl]');
    assert(await page.isVisible('#hint'));
    assert.match(await page.textContent('#hint'), /取消/);
    await cancelStroke();
    assert(await page.isVisible('#hint'), 'Cancellation dismissed pearl hint');
    const bare = await glass();
    await touch('touchStart', 156, 230);
    await touch('touchMove', 180, 300);
    assert(!(await glass()).equals(bare), 'Missing pearl preview');
    await touch('touchEnd');
    const dropped = await glass();
    assert(await page.isHidden('#hint'));
    await tap('#undo');
    assert((await glass()).equals(bare), 'Pearl left a trail');
    await drag(180, 245, 12, 255);
    assert((await glass()).equals(bare), 'Outside drop left a mark');
    await cancelStroke();
    await tap('#redo');
    assert((await glass()).equals(dropped), 'Cancelled pearl changed redo');
    await tap('#undo');
    await page.touchscreen.tap(180, 300);
    assert((await glass()).equals(dropped), 'Drag and tap landed differently');
    await tap('#finish');
    await verifyRestoration();
    await tap('#compare');
    await page.locator('#tray button').nth(4).tap();
    await tap('#coat');
    await tap('#finish');
    await compare(2);
    await tap('#resume');
    await page.keyboard.press('h');
    assert(await page.isHidden('header'));
    await page.touchscreen.tap(30, 250);
    assert(await page.isVisible('header'));
    assert.deepEqual(errors, []);
    console.log('Nail layers, comparison and clean view passed');
    await page.close();
    const shell = await browser.newPage({
      viewport: { width: 600, height: 1080 },
      hasTouch: true,
    });
    await serve(shell);
    await shell.goto(localURL + '#look=20310-p');
    await shell.tap('#keep');
    await shell.tap('#compare');
    await shell.waitForSelector('#edit:not([hidden])');
    // Leftmost coral tip of the second-row shell, outside its nominal radius.
    await shell.touchscreen.tap(144, 473);
    assert(await shell.isEnabled('[data-edit=raise]'));
    assert(await shell.isDisabled('#undo'));
    console.log('Shell tip selected without inserting another sticker');
  } finally {
    await browser.close();
  }
}
run().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
