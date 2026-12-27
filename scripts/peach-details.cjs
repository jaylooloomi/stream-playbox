const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(page);
    page.setDefaultTimeout(10000);
    const gallery = await browser.newPage({ viewport: { width: 800, height: 660 } });
    await gallery.setContent('<body style="margin:0"><canvas width="800" height="660"></canvas></body>');
    const click = (s) => page.click(s);
    const art = () => page.screenshot({clip: { x: 110, y: 140, width: 140, height: 250 }});
    const stars = process.argv.includes('--stars');
    for (let style = 0; style < 4; style++) {
      await page.goto('about:blank');
      await page.goto(localURL + (stars ? '#look=42' + style + '3' : '#look=4232') + style + '-p');
      await click('#keep');
      await click('#compare');
      const before = await art();
      await click('#gradient');
      await page.locator('.bases button').first().click();
      const after = await art();
      assert(!after.equals(before));
      await click('#undo');
      assert(before.equals(await art()), 'Undo changed inherited work');
      await click('#redo');
      assert(after.equals(await art()), 'Redo lost inherited details');
      await page.locator('header button').nth(1).click();
      await page.locator('header button').nth(2).click();
      await click('#coat');
      await click('#gradient');
      await page.locator('.bases button').first().click();
      assert(after.equals(await art()), 'Draft changed inherited details');
      await click('#finish');
      await click('#compare');
      await page.waitForSelector('#pair[open]');
      const data = await page.locator('#pair > canvas').evaluate(c => c.toDataURL());
      const retained = await gallery.evaluate(async ({ data, style }) => {
        const image = new Image();
        image.src = data;
        await image.decode();
        const ctx = document.querySelector('canvas').getContext('2d');
        for (let i = 0; i < 2; i++) {
          ctx.drawImage(image, 42 + i * 692, 226, 656, 1084, style * 200, i * 330, 200, 330);
        }
        // Count nearly unchanged pixels within the decorated part of the nail,
        // away from the skin and the fixed highlight along the left edge.
        const region = (row) => ctx.getImageData(
          style * 200 + 78, row * 330 + (style === 0 ? 87 : 124),
          52, style === 0 ? 24 : 80,
        ).data;
        const a = region(0), b = region(1);
        let stable = 0;
        for (let i = 0; i < a.length; i += 4) {
          if (Math.abs(a[i]-b[i]) + Math.abs(a[i+1]-b[i+1]) +
              Math.abs(a[i+2]-b[i+2]) < 12) stable++;
        }
        return stable;
      }, { data, style });
      console.log('Retained decoration pixels', retained);
      assert(retained > 60, 'Missing decoration for style ' + style);
      console.log('Style',style,'recolor, undo, redo, draft and A/B passed');
    }
    if (process.argv.includes('--photos'))
      await gallery.screenshot({path: stars ? 'docs/peach-studio/star-nails.png' : 'docs/peach-studio/inherited.png'});
    // Stop 1.25 seconds into the 2.5 second French tip pass. A tiny dot at
    // the cuticle takes over the design without touching the sampled tip.
    await page.addInitScript(() => {
      let queue = [];
      window.requestAnimationFrame = (fn) => queue.push(fn);
      window.advance = () => {
        for (let i = 0; i <= 37; i++) {
          const frame = queue;
          queue = [];
          frame.forEach((fn) => fn(i * 250));
        }
      };
    });
    await page.goto('about:blank');
    await page.goto(localURL + '#look=42320-p');
    await page.evaluate(() => window.advance());
    await page.mouse.click(180, 345);
    await page.evaluate(() => document.getElementById('coat').click());
    const download = page.waitForEvent('download');
    await page.evaluate(() => {
      document.getElementById('finish').click();
      document.getElementById('save').click();
    });
    const png = await require('node:fs/promises').readFile(await (await download).path());
    const sides = await gallery.evaluate(async (data) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + data;
      await image.decode();
      const ctx = document.querySelector('canvas').getContext('2d');
      ctx.drawImage(image, 0, 0, 540, 960);
      return [220, 320].map((x) => ctx.getImageData(x, 310, 1, 1).data[1]);
    }, png.toString('base64'));
    console.log('Half tip green channels', sides);
    assert(Math.min(...sides) < 160 && Math.max(...sides) > 220);
    await page.goto('about:blank');
    await page.goto(localURL + '#look=42323-p');
    await page.evaluate(() => window.advance());
    await page.mouse.click(180, 345);
    const ribbonDownload = page.waitForEvent('download');
    await page.evaluate(() => {
      for (const id of ['coat', 'finish', 'save']) document.getElementById(id).click();
    });
    const half = await require('node:fs/promises').readFile(await (await ribbonDownload).path());
    const counts = await gallery.evaluate(async data => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + data;
      await img.decode();
      const ctx = document.querySelector('canvas').getContext('2d');
      ctx.drawImage(img, 0, 0, 540, 960);
      return [220, 320].map(x => ctx.getImageData(x, 355, 1, 240).data
        .filter((v, i) => i % 4 === 1 && v > 225).length);
    }, half.toString('base64'));
    console.log('Half ribbon bright pixels', counts);
    assert(Math.min(...counts) < 10 && Math.max(...counts) > 25);
  } finally {
    await browser.close();
  }
}
run().catch((err) => { console.error(err); process.exitCode = 1; });
