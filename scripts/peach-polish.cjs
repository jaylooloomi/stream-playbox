const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({ viewport: {width:320,height:568},hasTouch:true,isMobile:true });
    page.setDefaultTimeout(9000);
    await serve(page);
    await page.goto(localURL + '#look=22310-p');
    const tap = (id) => page.tap(id);
    const snap = async (name) => {
      if (!process.argv.includes('--photos')) return;
      await page.waitForTimeout(400);
      await page.screenshot({path:'docs/peach-studio/'+name+'.png'});
    };
    const art = () => page.screenshot({clip:{x:90,y:130,width:140,height:225}});
    await tap('#make');
    await tap('#palette');
    const colors = page.locator('#polish-colors button');
    assert.equal(await colors.count(),24);
    assert.equal(new Set(await colors.allTextContents()).size,24);
    await snap('polish');
    await page.setViewportSize({width:568,height:320});
    assert(await page.locator('#polish').evaluate((d) =>
      d.scrollHeight === d.clientHeight && d.scrollWidth === d.clientWidth));
    await page.setViewportSize({width:320,height:568});
    await colors.nth(12).tap();
    assert(await page.isDisabled('#undo'));
    await tap('#coat');
    await tap('[data-tool=liner]');
    await tap('#palette');
    await colors.nth(15).tap();
    await page.mouse.move(125,190);
    await page.mouse.down();
    await page.mouse.move(195,235,{steps:10});
    await page.mouse.up();
    const first = await art();
    await page.locator('header button').nth(1).tap();
    await page.locator('header button').nth(2).tap();
    assert(first.equals(await art()));
    await tap('#palette');
    assert.equal(await colors.nth(15).getAttribute('aria-pressed'), 'true');
    await tap('#polish form button');
    await tap('#finish');
    await tap('#compare');
    await tap('#palette');
    await colors.nth(20).tap();
    assert(first.equals(await art()));
    await tap('#coat');
    const second = await art();
    assert(!second.equals(first));
    await tap('#undo');
    assert(first.equals(await art()));
    await tap('#redo');
    assert(second.equals(await art()));
    await tap('#finish');
    await tap('#compare');
    await page.waitForSelector('#pair[open]');
    await snap('polish-pair');
    console.log('24 colors, selection, base change, undo, redo, A/B passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode=1; });
