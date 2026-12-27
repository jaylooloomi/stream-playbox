// A first-time player accepts a request, delivers it, and reopens the keepsake.
const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');

async function delivery(browser) {
  const page = await browser.newPage({viewport: {width: 360, height: 640}, isMobile: true, hasTouch: true});
  page.setDefaultTimeout(8000);
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await serve(page, undefined, true);
  await page.goto(localURL);
  await page.tap('header nav button >> nth=0');
  await page.tap('#guest');
  assert.equal(await page.locator('#request-goals li').count(), 2);
  await page.tap('#request-start');
  await page.locator('#packs button').nth(1).tap();
  for (const [x, y] of [[150,230], [210,260], [160,320]]) await page.touchscreen.tap(x, y);

  for (let i = 0; i < 5 && (await page.textContent('#guest b')).includes('○'); i++) await page.tap('#theme');
  assert.equal(await page.textContent('#guest b'), '●●');
  // Removing a sticker takes the credit back and undo returns it.
  await page.tap('[data-edit=remove]');
  assert((await page.textContent('#guest b')).includes('○'));
  await page.tap('#undo');
  await page.tap('#finish');
  const photo = async () => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.tap('#save')]);
    return readFile(await file.path());
  };
  const during = await photo();
  await page.waitForTimeout(2600);
  assert(during.equals(await photo()), 'Confetti leaked into the photo');
  assert.equal(await page.textContent('#again'), '下一位客人');
  await page.tap('#guest');
  assert.match(await page.textContent('#served'), /1/);
  assert.equal(await page.locator('#shelf button').count(), 1);
  await page.tap('#guestbook form button >> nth=1');
  await page.tap('#again');
  assert(!(await page.textContent('#guest')).includes('3 張海洋'));

  // The shelf survives a reload and restores all three stickers for editing.
  page.on('dialog', dialog => dialog.accept());
  await page.goto('about:blank');
  await page.goto(localURL);
  await page.tap('#guest');
  await page.tap('#shelf button');
  await page.waitForFunction(() => location.hash.includes('~3.'));
  await page.tap('#make');
  await page.tap('#choose-layer');
  assert.equal(await page.locator('#layer-list button').count(), 3);
  await page.tap('#layers form button >> nth=1');
  await page.tap('#guest');
  await page.tap('#tidy');
  await page.tap('#shelf button');
  assert.equal(await page.locator('#shelf button').count(), 0);
  await page.close();
  assert.deepEqual(errors, []);
}
async function swipe(browser) {
  // One natural swipe, short of the rim, seals the film and pleases the guest.
  const film = await browser.newPage({viewport: {width: 360, height: 640}});
  await serve(film);
  await film.goto(localURL);
  await film.click('header nav button >> nth=1');
  // Reading a request holds the rotation still.
  await film.click('header nav button >> nth=3');
  await film.click('#guest');
  const asked = await film.textContent('#request-line');
  await film.waitForTimeout(12500);
  assert.equal(await film.textContent('#request-line'), asked, 'Request changed while reading');
  await film.click('#guestbook form button >> nth=1');
  await film.click('header nav button >> nth=1');
  await film.click('#make');
  assert.equal(await film.getAttribute('#sound', 'aria-pressed'), 'true');
  // Start and stop well inside both rims, then interrupt the final glide.
  await film.mouse.move(180, 145);
  await film.mouse.down();
  await film.mouse.move(180, 462, {steps: 12});
  await film.mouse.up();
  await film.evaluate(() => {
    document.querySelector('#undo').click();
    document.querySelector('#redo').click();
    document.querySelector('#paper').click();
    document.querySelector('#undo').click();
  });
  await film.waitForSelector('#result:not([hidden])', {timeout: 3000});
  assert.equal(await film.textContent('#again'), '下一位客人');
  // Playing again after opening a shared recipe brings the guests back.
  await film.evaluate(() => { location.hash = '#look=20310-p'; });
  await film.waitForFunction(() => document.querySelector('#guest span').textContent === '作品架');
  await film.click('#keep');
  await film.click('#again');
  assert.notEqual(await film.textContent('#guest b'), '');
  await film.close();
}
async function peeling(browser) {
  const page = await browser.newPage({viewport: {width: 360, height: 640}});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await serve(page, undefined, true);
  await page.goto(localURL);
  await page.click('header nav button >> nth=1');
  await page.click('#make');
  await page.mouse.move(180, 140);
  await page.mouse.down();
  await page.mouse.move(180, 480, {steps: 9});
  await page.mouse.up();
  await page.waitForSelector('#result:not([hidden])');
  const save = async () => {
    const [file] = await Promise.all([page.waitForEvent('download'), page.click('#save')]);
    return readFile(await file.path());
  };
  assert.equal(await page.textContent('#guest span'), '最後，撕開保護膜');
  assert.notEqual(await page.textContent('#again'), '下一位客人');
  const covered = await save();
  const pull = async (x, y) => {
    await page.mouse.move(250, 115);
    await page.mouse.down();
    await page.mouse.move(x, y, {steps: 5});
    await page.mouse.up();
    await page.waitForTimeout(1500);
  };
  await pull(230, 140);
  assert.match(await page.textContent('#hint'), /撕開/, 'A short tug removed the liner');
  await pull(100, 350);
  assert.equal(await page.textContent('#hint'), '完美貼合！');
  assert.equal(await page.textContent('#again'), '下一位客人');
  await page.waitForTimeout(2600);
  assert(await photoDrift(page, covered, await save()) <= 1, 'Liner leaked into the photo');
  // Starting over with the liner still attached leaves nothing behind.
  await page.click('#revise');
  assert(await page.isVisible('#edit'));
  assert.deepEqual(errors, []);
  await page.close();
}
async function demoPeel(browser) {
  // The demonstration peels with sound, and reaching for it continues the pull.
  const page = await browser.newPage({viewport: {width: 360, height: 640}});
  await page.addInitScript(() => {
    const create = AudioContext.prototype.createBiquadFilter;
    window.filters = [];
    AudioContext.prototype.createBiquadFilter = function () {
      const filter = create.call(this);
      window.filters.push(filter);
      return filter;
    };
  });
  await serve(page, undefined, true);
  await page.goto(localURL + '#look=51310-p.w3');
  await page.click('#sound');
  await page.click('#effects');
  await page.click('#done');
  // Only the liner uses this narrow band.
  const tears = () => page.evaluate(() => window.filters.filter(f => Math.abs(f.Q.value - 1.6) < 0.01).length);
  await page.waitForFunction(() => window.filters.some(f => Math.abs(f.Q.value - 1.6) < 0.01), null, {timeout: 20000});
  assert(await tears() > 0);
  await page.mouse.move(180, 200);
  await page.mouse.down();
  await page.mouse.move(60, 420, {steps: 5});
  await page.mouse.up();
  await page.waitForFunction(() => document.querySelector('#hint').textContent === '完美貼合！');
  assert(await page.isVisible('#result'));
  await page.close();
}
async function takeover(browser) {
  // Stickers from the demonstration do not count until the player edits them.
  const page = await browser.newPage({viewport: {width: 360, height: 640}});
  await serve(page);
  await page.goto(localURL + '#look=20310-p');
  await page.click('header nav button >> nth=2');
  await page.click('header nav button >> nth=3');
  await page.click('header nav button >> nth=0');
  await page.waitForTimeout(4000);
  await page.mouse.click(180, 300);
  assert.match(await page.textContent('#guest'), /貼 3 張海洋貼紙 [01]\/3/);
  await page.close();

  // Muting before the first touch is a choice, and it is remembered.
  const quiet = await browser.newPage({viewport: {width: 360, height: 640}});
  await serve(quiet);
  await quiet.goto(localURL);
  await quiet.click('#sound');
  await quiet.click('#mute');
  await quiet.click('#done');
  await quiet.click('#make');
  await quiet.waitForTimeout(300);
  assert.equal(await quiet.getAttribute('#sound', 'aria-pressed'), 'false');
  await quiet.close();
}
async function pearls(browser) {
  // Moving a pearl is not placing another one.
  const nail = await browser.newPage({viewport: {width: 360, height: 640}});
  await serve(nail);
  await nail.goto(localURL);
  await nail.click('header nav button >> nth=2');
  await nail.click('#make');
  await nail.click('#coat');
  await nail.click('[data-tool=pearl]');
  await nail.mouse.click(180, 260);
  for (let i = 0; i < 2; i++) {
    await nail.mouse.move(180, 260 + i * 30);
    await nail.mouse.down();
    await nail.mouse.move(180, 290 + i * 30, {steps: 3});
    await nail.mouse.up();
  }
  assert.match(await nail.textContent('#guest'), /1\/3/);
  await nail.close();
}
async function caption(browser) {
  // The opt-in stream caption follows the demonstration and takes no input.
  const stream = await browser.newPage({viewport: {width: 1280, height: 720}});
  await serve(stream);
  await stream.goto(localURL + '?clean=1&guest=1#look=20310-p');
  assert(await stream.isVisible('#guest'));
  assert.equal(await stream.textContent('#guest span'), '想把大海帶在身上');
  assert.equal(await stream.evaluate(() => getComputedStyle(document.querySelector('#guest')).pointerEvents), 'none');
  assert(await stream.evaluate(() => document.querySelector('#guest').inert));
  await stream.waitForFunction(() => document.querySelector('#guest.happy'), null, {timeout: 20000});
  await stream.close();

  // The wish follows the stickers on the case, not the tray left open.
  const moon = Buffer.alloc(17);
  moon[0] = 24;
  [300, 600, 90, 0].forEach((value, i) => moon.writeFloatBE(value, 1 + 4 * i));
  const shared = await browser.newPage({viewport: {width: 360, height: 640}});
  await serve(shared);
  await shared.goto(localURL + '?clean=1&guest=1#look=20310-p~' + moon.toString('base64url'));
  await shared.waitForFunction(() => document.querySelector('#guest span').textContent);
  assert.equal(await shared.textContent('#guest span'), '想住進星空裡');
  await shared.close();
}
async function keeping(browser) {
  // Keeping a demonstration saves it without claiming the request.
  const keeper = await browser.newPage({viewport: {width: 360, height: 640}, reducedMotion: 'reduce'});
  await serve(keeper);
  await keeper.goto(localURL);
  await keeper.click('header nav button >> nth=2');
  await keeper.click('#keep');
  await keeper.click('#guest');
  assert.equal(await keeper.textContent('#served'), '');
  assert.equal(await keeper.locator('#shelf button').count(), 1);
  await keeper.click('#free');
  await keeper.close();
}
async function layouts(browser) {
  for (const [width, height] of [[320,568], [360,640], [768,1024], [1280,720], [480,320], [540,300], [844,390]]) {
    const view = await browser.newPage({viewport: {width, height}});
    await serve(view);
    await view.goto(localURL);
    for (const mode of [0, 1, 2]) {
      await view.click('header nav button >> nth=3');
      await view.click('header nav button >> nth=' + mode);
      for (const manual of [false, true]) {
        if (manual) await view.click('#make');
        const clash = await view.evaluate(() => {
          const a = document.querySelector('#guest').getBoundingClientRect();
          if (a.left < 0 || a.right > innerWidth || a.top < 0) return 'offscreen';
          return [...document.querySelectorAll('header button, footer button')].filter(node => {
            const b = node.getBoundingClientRect();
            return b.width && b.right > a.left && b.left < a.right && b.bottom > a.top && b.top < a.bottom;
          }).map(node => node.textContent).join();
        });
        assert.equal(clash, '', width + 'x' + height + ' mode ' + mode);
      }
    }
    await view.keyboard.press('h');
    assert(await view.isHidden('#guest'), 'Request visible on stream');
    await view.close();
  }
}
async function run() {
  const browser = await launch();
  try {
    // Independent pages share one browser. The layouts run alone at the end.
    await Promise.all([delivery, swipe, pearls].map(test => test(browser)));
    await Promise.all([caption, keeping, takeover].map(test => test(browser)));
    await Promise.all([peeling, demoPeel].map(test => test(browser)));
    await layouts(browser);
    console.log('Request, delivery, shelf, swipe, pearls, caption and seven layouts passed');
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
