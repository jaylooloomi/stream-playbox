const assert = require('node:assert/strict');
const { readFile } = require('node:fs/promises');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: { width: 360, height: 640 } });
    await serve(page);
    await page.addInitScript(() => {
      let seed = 57;
      Math.random = () => ((seed = Math.imul(seed, 16807) >>> 0) / 4294967296);
    });
    const sheet = await browser.newPage({viewport: {width: 800, height: 400}});
    await sheet.setContent('<body style="margin:0"><canvas width="800" height="400"></canvas></body>');
    const render = async (url) => {
      await page.goto('about:blank');
      await page.goto(url);
      await page.click('#share');
      assert.equal(await page.inputValue('#link'), url);
      await page.click('#invite form button:last-child');
      await page.click('#keep');
      const saving = page.waitForEvent('download');
      await page.click('#save');
      return readFile(await (await saving).path());
    };
    const cases = process.argv.includes('--cases');
    const stars = process.argv.includes('--stars');
    const codes = stars ? ['51230-p.w3','51230-p','51231-p','51232-p']
      : cases ? ['20310-p','20311-p','20312-p','20313-p']
      : ['21310-p','51310-p','51311-p','51312-p'];
    for (const [i, code] of codes.entries()) {
      const url = localURL + '#look=' + code;
      const image = await render(url);
      const drift = await photoDrift(page, image, await render(url));
      if (drift) console.log(code, 'channel drift', drift);
      assert(drift <= 1, 'Unstable replay ' + code);
      await sheet.evaluate(async ({ i, png }) => {
        const image = new Image();
        image.src = 'data:image/png;base64,' + png;
        await image.decode();
        document.querySelector('canvas').getContext('2d').drawImage(
          image, 60, 0, 960, 1920, i * 200, 0, 200, 400,
        );
      }, { i, png: image.toString('base64') });
      console.log('Replay and export passed', code);
    }
    if (process.argv.includes('--photos'))
      await sheet.screenshot({path: stars ? 'docs/peach-studio/twilight.png'
        : cases ? 'docs/peach-studio/case-layouts.png'
        : 'docs/peach-studio/wallpapers.png'});
    if (cases) return;
    await page.goto(localURL);
    await page.locator('header button').nth(1).click();
    const generated = await page.evaluate(() => {
      const click = id => document.getElementById(id).click();
      for (let i = 0; i < 30; i++) {
        click('share');
        const url = document.getElementById('link').value;
        document.querySelector('#invite form button:last-child').click();
        if (url.endsWith('.w3')) return url;
        click('next');
      }
    });
    assert(generated?.includes('#look=51'), 'Classic wallpaper missing from rotation');
    await page.click('#keep');
    const saved = page.waitForEvent('download');
    await page.click('#save');
    const original = await readFile(await (await saved).path());
    assert(original.equals(await render(generated)), 'Classic wallpaper changed on replay');
    console.log('Generated classic wallpaper replay passed', new URL(generated).hash);
  } finally {
    await browser.close();
  }
}
run().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
