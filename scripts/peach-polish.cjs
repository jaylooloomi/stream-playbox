const assert = require('node:assert/strict');
const { launch, serve, localURL, photoDrift } = require('./peach-browser.cjs');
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
    assert(await photoDrift(page, first, await art()) <= 1);
    await tap('#palette');
    assert.equal(await colors.nth(15).getAttribute('aria-pressed'), 'true');
    await tap('#polish form button');
    await tap('#finish');
    await tap('#compare');
    await tap('#palette');
    await colors.nth(20).tap();
    assert(await photoDrift(page, first, await art()) <= 1);
    await tap('#coat');
    const second = await art();
    assert(!second.equals(first));
    await tap('#undo');
    assert(await photoDrift(page, first, await art()) <= 1);
    await tap('#redo');
    assert(await photoDrift(page, second, await art()) <= 1);
    await tap('#finish');
    await tap('#compare');
    await page.waitForSelector('#pair[open]');
    await snap('polish-pair');
    console.log('24 colors, selection, base change, undo, redo, A/B passed');
    await page.goto('about:blank');
    await page.goto(localURL + '#look=42321-p');
    await tap('#make');
    await tap('#gradient');
    assert.equal(await colors.count(), 20);
    assert.match(await colors.nth(13).getAttribute('aria-label'), /^同款/);
    await snap('gradient-tray');
    await page.setViewportSize({width:568,height:320});
    assert(await page.locator('#polish').evaluate((d) =>
      d.scrollHeight === d.clientHeight && d.scrollWidth === d.clientWidth));
    await page.setViewportSize({width:320,height:568});
    await colors.nth(13).tap();
    await tap('[data-tool=pearl]');
    await page.touchscreen.tap(160, 240);
    const decorated = await art();
    await tap('#gradient');
    assert.equal(await colors.nth(13).getAttribute('aria-pressed'), 'true');
    await colors.nth(13).tap();
    await tap('#undo');
    assert(!decorated.equals(await art()), 'Repeated base added an undo step');
    await tap('#redo');
    assert(await photoDrift(page, decorated, await art()) <= 1);
    await tap('#finish');
    async function link(id) {
      await tap(id);
      const url = await page.inputValue('#link');
      assert.match(url, /!n[12]/);
      await tap('#invite form button:last-child');
      return url;
    }
    const blueLink = await link('#share-case');
    const [card] = await Promise.all([page.waitForEvent('download'), tap('#color-card')]);
    assert.match(card.suggestedFilename(), /Palette-.*\.png$/);
    const data = await require('node:fs/promises').readFile(await card.path());
    const samples = await page.evaluate(async encoded => {
      const img = new Image();
      img.src = 'data:image/png;base64,' + encoded;
      await img.decode();
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const c = canvas.getContext('2d');
      c.drawImage(img, 0, 0);
      return [[832,618],[986,618],[1140,618],[832,852]].map(([x,y]) =>
        Array.from(c.getImageData(x,y,1,1).data).slice(0,3));
    }, data.toString('base64'));
    assert.deepEqual(samples, [[35,71,121],[98,156,230],[178,223,244],[207,69,99]]);
    if (process.argv.includes('--card')) await card.saveAs('docs/peach-studio/color-card.png');
    await tap('#compare');
    await tap('#gradient');
    await colors.nth(0).tap();
    const warm = await art();
    assert(!decorated.equals(warm));
    await tap('#undo');
    assert(await photoDrift(page, decorated, await art()) <= 1);
    await tap('#redo');
    assert(await photoDrift(page, warm, await art()) <= 1);
    await tap('#finish');
    async function readCard(id, prefix) {
      const [file] = await Promise.all([page.waitForEvent('download'), tap(id)]);
      assert(file.suggestedFilename().includes(prefix));
      return require('node:fs/promises').readFile(await file.path());
    }
    const warmCard = await readCard('#color-card', 'Palette-');
    const warmLink = await link('#share-case');
    assert.notEqual(blueLink, warmLink);
    assert(!warmCard.equals(data));
    await tap('#compare');
    await page.waitForSelector('#pair[open]');
    await snap('gradient-pair');
    if (process.argv.includes('--pair-photo'))
      await page.screenshot({path:'docs/peach-studio/gradient-pair.png'});
    for (const landscape of [false, true]) {
      if (landscape) {
        await tap('#pair [value=edit-a]');
        await tap('#finish');
        await tap('#compare');
        await page.setViewportSize({width:568,height:320});
      }
      await page.waitForSelector('#pair[open]');
      assert(await page.locator('#pair').evaluate(p =>
        p.scrollWidth <= p.clientWidth && p.scrollHeight <= p.clientHeight));
      for (const [side, expected] of [['A', data], ['B', warmCard]]) {
        const id = '#card-' + side.toLowerCase();
        assert.equal(await link('#share-' + side.toLowerCase()), side === 'A' ? blueLink : warmLink);
        assert.equal(await page.textContent(id), '配色卡 ' + side);
        const drift = await photoDrift(page, expected, await readCard(id, 'Palette-' + side + '-'));
        if (drift) console.log('Card ' + side + ' channel drift', drift);
        assert(drift <= 1, 'Wrong card ' + side + ', drift ' + drift);
      }
    }
    console.log('Matching gradient, pearl, duplicate suppression and A/B passed');
    await page.goto('about:blank');
    await page.setViewportSize({width:320,height:568});
    await page.goto(localURL + '#look=42323-p');
    await tap('#make');
    for (const button of await page.locator('#finish-tools button').all()) {
      const box = await button.boundingBox();
      assert(box.x >= 0 && box.x + box.width <= 320, 'Tool outside viewport');
    }
    await tap('#gradient');
    await colors.nth(13).tap();
    await tap('[data-tool=ribbon]');
    await tap('#palette');
    await colors.nth(9).tap();
    const blank = await art();
    async function ribbon(x) {
      await page.mouse.move(160, 208);
      await page.mouse.down();
      await page.mouse.move(x, 225, {steps: 8});
      await page.mouse.up();
      return art();
    }
    const left = await ribbon(131);
    assert(!left.equals(blank));
    await tap('#undo');
    assert(await photoDrift(page, blank, await art()) <= 1);
    const right = await ribbon(189);
    assert(!right.equals(left) && !right.equals(blank));
    await tap('#gradient');
    await colors.nth(0).tap();
    const recolored = await art();
    assert(!right.equals(recolored));
    await tap('#undo');
    assert(await photoDrift(page, right, await art()) <= 1, 'Replayed ribbon drifted');
    await tap('#redo');
    assert(await photoDrift(page, recolored, await art()) <= 1);
    await tap('#undo');
    if (process.argv.includes('--ribbon')) {
      await page.waitForTimeout(450);
      await page.screenshot({path:'docs/peach-studio/ribbon-tool.png'});
    }
    console.log('Ribbon direction, color, gradient and undo passed');
  } finally {
    await browser.close();
  }
}
run().catch((error) => { console.error(error); process.exitCode=1; });
