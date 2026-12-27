const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({
      viewport: {width: 320, height: 568}, isMobile: true, hasTouch: true,
    });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await serve(page);
    await page.goto(localURL + '#look=42323-p!n2abc');
    const repair = page.locator('#repair[open]');
    await repair.waitFor();
    const submit = async text => {
      await repair.locator('input').fill(text);
      await repair.locator('[type=submit]').tap();
    };
    await submit('https://example.org/#c1broken');
    assert(await page.textContent('#repair-error'));
    assert(await repair.isVisible());
    if (process.argv.includes('--photo')) {
      await page.waitForTimeout(450);
      await page.screenshot({path:'docs/peach-studio/link-recovery.png'});
    }
    const recipe = '#look=51310-p.w2';
    await submit('https://example.org/' + recipe);
    await page.waitForURL(localURL + recipe);
    await page.tap('#make');
    await page.mouse.move(160, 133);
    await page.mouse.down();
    await page.mouse.move(160, 275, {steps: 4});
    await page.mouse.up();
    const hint = await page.textContent('#hint');
    assert(hint.endsWith('%') && !hint.endsWith(' 0%'));
    const shot = () => page.screenshot({clip:{x:90,y:125,width:140,height:260}});
    const before = await shot();
    await page.evaluate(() => { location.hash = '#look=20310-p~bad'; });
    await repair.waitFor();
    assert.equal(new URL(page.url()).hash, recipe);
    await page.tap('#repair-dismiss');
    assert.equal(await page.textContent('#hint'), hint);
    assert(before.equals(await shot()), 'Dismiss changed the draft');
    await page.evaluate(() => { location.hash = '#c1bad'; });
    await repair.waitFor();
    await submit(recipe);
    await page.waitForSelector('#auto:not([hidden])');
    await page.locator('header button').nth(1).tap();
    assert.equal(await page.textContent('#hint'), hint);
    assert(before.equals(await shot()), 'Reloading same recipe lost the draft');
    const sticker = Buffer.alloc(17);
    [300, 700, 80].forEach((v, i) => sticker.writeFloatBE(v, 1 + 4 * i));
    const stack = Buffer.concat(Array(6).fill(sticker)).toString('base64url');
    const full = '#look=20310-p~6.' + stack;
    await page.evaluate(hash => { location.hash = hash; }, full.slice(0, -68));
    await repair.waitFor();
    await submit(full);
    await page.waitForURL(localURL + full);
    await page.waitForSelector('#repair:not([open])', {state:'attached'});
    assert.deepEqual(errors, []);
    console.log('Invalid, corrected, dismissed and same-link recovery passed', hint);
  } finally {
    await browser.close();
  }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
