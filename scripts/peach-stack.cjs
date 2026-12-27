const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');

async function run() {
  const browser = await launch();
  try {
    const page = await browser.newPage({viewport:{width:320,height:568}});
    await serve(page);
    const bytes = Buffer.alloc(80 * 17);
    for (let i = 0; i < 80; i++) {
      bytes[17*i] = i % 32;
      const coords = [70 + i*107 % 460, 320 + i*89 % 800, 40 + i % 51, Math.sin(i)];
      coords.forEach((v,j) => bytes.writeFloatBE(v, 17*i + 1 + 4*j));
    }
    await page.addInitScript(() => {
      const queue = [];
      window.requestAnimationFrame = cb => queue.push(cb);
      window.stamps = 0;
      const ctx = CanvasRenderingContext2D.prototype;
      const original = ctx.drawImage;
      ctx.drawImage = function(image, ...args) {
        if (this.canvas.width === 600 && image.width === 512 && args.length === 4) {
          window.stamps++;
          window.artwork = this.canvas;
        }
        return original.call(this, image, ...args);
      };
      window.play = () => {
        document.getElementById('speed').click();
        const t = performance.now();
        for (let i = 0; i <= 142; i++)
          queue.splice(0).forEach(cb => cb(t + i * 250));
      };
    });
    await page.goto(localURL + '#look=20333-p~' + bytes.toString('base64url'));
    const result = await page.evaluate(() => {
      window.play();
      const count = window.stamps;
      const final = window.artwork.toDataURL();
      document.getElementById('keep').click();
      return {count, redraw: window.stamps - count, same: final === window.artwork.toDataURL()};
    });
    console.log(result);
    assert.deepEqual(result, {count:80, redraw:80, same:true});
  } finally { await browser.close(); }
}
run().catch(e => {console.error(e);process.exitCode = 1;});
