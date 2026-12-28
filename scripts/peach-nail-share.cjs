const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const errors = [];
    async function open() {
      const p = await browser.newPage({viewport:{width:320,height:568}, isMobile:true, hasTouch:true});
      p.setDefaultTimeout(8000);
      p.on('pageerror', e => errors.push(e.message));
      await serve(p);
      return p;
    }
    const host = await open(), guest = await open();
    async function share(page) {
      await page.tap('#share-case');
      const url = await page.inputValue('#link');
      assert.match(url, /!n[12]/);
      await page.tap('#invite form button:last-child');
      return url;
    }
    async function save(page) {
      const [file] = await Promise.all([page.waitForEvent('download'), page.tap('#save')]);
      return (await readFile(await file.path())).toString('base64');
    }
    for (const demo of [false, true]) {
      const stars = process.argv.includes('--stars');
      await host.goto(localURL + (stars ? '#look=4243' : '#look=4232') + (demo ? '1' : '3') + '-p');
      if (demo) {
        await host.tap('#keep');
        await host.tap('#revise');
      } else {
        await host.tap('#make');
        await host.tap('#gradient');
        await host.locator('.bases button').nth(stars ? 19 : 13).tap();
      }
      await host.tap('[data-tool=ribbon]');
      await host.touchscreen.tap(189, 243);
      if (!demo) {
        await host.tap('[data-tool=liner]');
        await host.mouse.move(138, 260);
        await host.mouse.down();
        await host.mouse.move(182, 210, {steps: 300});
        await host.mouse.up();
      }
      await host.tap('[data-tool=pearl]');
      await host.touchscreen.tap(160, 175);
      await host.mouse.move(160, 175);
      await host.mouse.down();
      await host.mouse.move(172, 192, {steps: 4});
      await host.mouse.up();
      await host.tap('#finish');
      for (const width of [360, 361, 390, 440, 320]) {
        await host.setViewportSize({width, height:568});
        const bar = await host.locator('#result').boundingBox();
        assert(bar.x >= 0 && bar.x + bar.width <= width, JSON.stringify({width, bar}));
      }
      const url = await share(host);
      assert(url.includes(demo ? '!n1' : '!n2'));
      const before = await save(host);
      if (!demo) {
        await guest.goto(url.slice(0, -20));
        await guest.fill('#repair input', url);
        await guest.tap('#repair [type=submit]');
        await guest.waitForURL(url);
      } else await guest.goto(url);
      const after = await save(guest);
      const changed = await guest.evaluate(async data => {
        const ctx = document.createElement('canvas').getContext('2d');
        ctx.canvas.width = 270;
        ctx.canvas.height = 480;
        const images = [];
        for (const png of data) {
          const img = new Image();
          img.src = 'data:image/png;base64,' + png;
          await img.decode();
          ctx.drawImage(img, 0, 0, 270, 480);
          images.push(ctx.getImageData(60, 85, 150, 305).data);
        }
        return images[0].filter((v,i) => Math.abs(v-images[1][i]) > 8).length;
      }, [before, after]);
      console.log({demo, changed, length:url.length});
      assert(changed < 180);
      await guest.emulateMedia({ reducedMotion: 'reduce' });
      await guest.tap('#process');
      const slider = guest.locator('#steps input');
      assert(await guest.locator('#steps').evaluate(d =>
        d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight));
      const total = await slider.getAttribute('max');
      assert.equal(await guest.textContent('#step-play'), '播放');
      const art = () => guest.screenshot({clip:{x:110,y:150,width:100,height:170}});
      const start = await art();
      await guest.tap('#step-play');
      await guest.waitForFunction(() => document.querySelector('#steps input').valueAsNumber > 0);
      await guest.tap('#step-play');
      const paused = await art();
      assert(!start.equals(paused));
      await guest.waitForTimeout(900);
      assert(paused.equals(await art()), 'Paused timeline changed');
      await slider.fill('0');
      assert(start.equals(await art()), 'Seek did not restore start');
      await guest.tap('#step-play');
      await guest.waitForFunction(() => document.querySelector('#step-play').textContent === '重播',
        null, {timeout: 15000});
      assert.equal(await slider.inputValue(), total);
      if (!demo && process.argv.includes('--photo'))
        await guest.screenshot({path:'docs/peach-studio/nail-process.png'});
      await guest.tap('#step-play');
      assert.equal(await slider.inputValue(), '0');
      await guest.keyboard.press('Escape');
      const drift = await photoDrift(guest, after, await save(guest));
      assert(drift <= 1, 'Replay changed the original photo by ' + drift);
      assert.equal(await share(guest), url);
      await guest.emulateMedia({ reducedMotion: 'no-preference' });
      await guest.setViewportSize({width:568,height:320});
      await guest.tap('#process');
      await guest.waitForFunction(() => document.querySelector('#steps input').valueAsNumber > 0);
      const bar = await guest.locator('#steps').boundingBox();
      assert(await guest.locator('#steps').evaluate(d =>
        d.scrollWidth <= d.clientWidth && d.scrollHeight <= d.clientHeight));
      assert(bar.x > 350 && bar.y >= 0 && bar.x + bar.width <= 568 && bar.y + bar.height <= 320);
      await guest.tap('#step-end');
      await guest.setViewportSize({width:320,height:568});
      assert.equal(await share(guest), url);
      await guest.tap('#revise');
      await guest.tap('#undo');
      await guest.tap('#finish');
      assert.notEqual(await share(guest), url);
      await guest.tap('#revise');
      await guest.tap('#redo');
      await guest.tap('#finish');
      assert.equal(await share(guest), url);
    }
    assert.deepEqual(errors, []);
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
