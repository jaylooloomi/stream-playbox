const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport:{width:320,height:568},hasTouch:true,isMobile:true});
    await serve(page);
    await page.addInitScript(() => {
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      window.radii = [];
      CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
        if (image.width === 324 && this.canvas.width === 100) {
          const pixels = image.getContext('2d').getImageData(0,0,324,324).data;
          let radius = 0;
          for (let i=0; i<324*324; i++) {
            if (pixels[4*i+3] >= 128)
              radius = Math.max(radius, Math.hypot(i%324-161.5, Math.floor(i/324)-161.5));
          }
          window.radii.push(Math.ceil(radius)+2);
        }
        return draw.call(this, image, ...args);
      };
    });
    await page.goto(localURL+'#look=20333-p');
    await page.tap('#keep');
    await page.waitForTimeout(1700);
    await page.screenshot({path:'docs/peach-studio/star-trip.png'});
    await page.tap('#revise');
    const radii = await page.evaluate(() => window.radii.slice(-8));
    console.log(radii);
    assert.equal(radii.length, 8);
    assert(radii.every((r,i) => r <= [125,127,123,133,126,119,123,128][i]));
    assert.equal(await page.locator('#packs [aria-pressed=true]').textContent(),'星旅');
    await page.setViewportSize({width:568,height:320});
    await page.locator('#packs button').first().tap({timeout:3000});
    await page.locator('#packs button').last().tap({timeout:3000});
    for (const item of await page.locator('#tray button').all())
      await item.tap({trial:true, timeout:3000});
    await page.setViewportSize({width:320,height:568});
    await page.tap('#finish');
    await page.tap('#share-case');
    const full = await page.inputValue('#link');
    await page.check('#compact');
    const compact = await page.inputValue('#link');
    assert.notEqual(compact, full);
    for (const url of [full, compact]) {
      await page.goto('about:blank');
      await page.goto(url);
      await page.tap('#make');
      await page.tap('#choose-layer');
      const labels = await page.locator('#layer-list button').evaluateAll(nodes =>
        nodes.map(b => b.getAttribute('aria-label').split('，')[1]));
      assert.equal(new Set(labels).size, 8);
      assert(labels.includes('衛星') && labels.includes('月兔'));
    }
  } finally { await browser.close(); }
}
run().catch(error => {console.error(error); process.exitCode = 1;});
