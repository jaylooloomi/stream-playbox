const assert = require('node:assert/strict');
const { launch, serve, localURL } = require('./peach-browser.cjs');
const { execFileSync } = require('node:child_process');
const path = require('node:path');

async function buildVersion(revision) {
  const {build} = await import('vite');
  const source = revision === 'current' ? undefined :
    execFileSync('git', ['show', revision + ':src/peach-studio/main.ts'], {encoding:'utf8'});
  const result = await build({
    configFile:false, logLevel:'error',
    plugins:[{name:'stack-replay', enforce:'pre', transform(_, id) {
      if (id.endsWith('/src/peach-studio/main.ts')) return source;
    }}],
    build:{write:false, target:'es2022',
      rollupOptions:{input:path.resolve('games/peach-studio/index.html')}},
  });
  return new Map(result.output.map(item => ['/' + item.fileName, Buffer.from(item.code || item.source)]));
}

async function sample(browser, files, revision) {
  const page = await browser.newPage({viewport:files ? {width:960,height:540} : {width:320,height:568}});
  try {
    await serve(page, files);
    const bytes = Buffer.alloc(80 * 17);
    for (let i = 0; i < 80; i++) {
      bytes[17*i] = i % 32;
      const coords = [70 + i*107 % 460, 320 + i*89 % 800, 40 + i % 51, Math.sin(i)];
      coords.forEach((v,j) => bytes.writeFloatBE(v, 17*i + 1 + 4*j));
    }
    await page.addInitScript(() => {
      const queue = [];
      const raf = window.requestAnimationFrame.bind(window);
      window.requestAnimationFrame = cb => queue.push(cb);
      window.stamps = 0;
      window.copies = 0;
      const gl = WebGL2RenderingContext.prototype;
      window.uploads = 0;
      const upload = gl.texSubImage2D;
      gl.texSubImage2D = function (...args) {
        const source = args.at(-1);
        if (source?.width === 512 && source.height === 512) window.uploads++;
        return upload.apply(this, args);
      };
      const copy = gl.copyTexSubImage2D;
      gl.copyTexSubImage2D = function (...args) {
        window.copies++;
        return copy.apply(this, args);
      };
      const ctx = CanvasRenderingContext2D.prototype;
      const original = ctx.drawImage;
      ctx.drawImage = function(image, ...args) {
        if (this.canvas.width === 600 && image.width === 512 && args.length === 4) {
          window.stamps++;
          window.composite = this.canvas;
          window.artwork = this.canvas;
        } else if (image === window.composite && this.canvas.width === 600) {
          window.artwork = this.canvas;
        }
        return original.call(this, image, ...args);
      };
      window.play = async timed => {
        document.getElementById('speed').click();
        const times = [], lands = [], cpu = [];
        const t = performance.now();
        let warmCopies;
        for (let i = 0; i <= 142; i++) {
          const count = window.stamps;
          const start = performance.now();
          queue.splice(0).forEach(cb => cb(t + i * 250));
          if (!i) warmCopies = window.copies;
          const cost = performance.now() - start;
          if (!timed) continue;
          await new Promise(resolve => raf(resolve));
          const elapsed = performance.now() - start;
          if (i > 10) {
            times.push(elapsed);
            if (count !== window.stamps) {
              lands.push(elapsed);
              cpu.push(cost);
            }
          }
        }
        const copies = window.copies - warmCopies;
        if (!timed) return {uploads:window.uploads, copies};
        const percentile = (a,p) => +a.sort((x,y)=>x-y)[Math.ceil(a.length*p)-1].toFixed(2);
        const gl = document.querySelector('body > canvas').getContext('webgl2');
        const info = gl.getExtension('WEBGL_debug_renderer_info');
        return {uploads:window.uploads, copies, gpu:info && gl.getParameter(info.UNMASKED_RENDERER_WEBGL),
          fps:+(1000 * times.length / times.reduce((a,b)=>a+b)).toFixed(2),
          landingP95:percentile(lands,.95), cpuMedian:percentile(cpu,.5), cpuP95:percentile(cpu,.95)};
      };
    });
    await page.goto(localURL + '#look=20333-p~' + bytes.toString('base64url'));
    const result = await page.evaluate(async timed => {
      const metrics = await window.play(timed);
      const count = window.stamps;
      const final = window.artwork.toDataURL();
      const pixels = () => window.artwork.getContext('2d').getImageData(0,0,600,1200).data;
      const a = pixels();
      document.getElementById('keep').click();
      const b = pixels();
      let changed = 0, max = 0, peak;
      for (let i=0; i<a.length; i++) if (a[i] !== b[i]) {
        changed++;
        if (Math.abs(a[i]-b[i]) > max) peak = [Math.floor(i/4)%600,Math.floor(i/2400),a[i],b[i]];
        max = Math.max(max, Math.abs(a[i]-b[i]));
      }
      if (metrics) Object.assign(metrics, {changed,max,peak});
      return {metrics, count, redraw: window.stamps - count, same: final === window.artwork.toDataURL()};
    }, !!files);
    const {metrics, ...counts} = result;
    console.log(revision ?? 'dist', counts, metrics ?? '');
    if (!revision || revision === 'current') assert.equal(metrics.copies, 0);
    assert.deepEqual(counts, {count:revision === '7987bd7' ? 3240 : 80, redraw:80, same:true});
  } finally { await page.close(); }
}
async function run() {
  const browser = await launch([]);
  try {
    if (!process.argv.includes('--compare')) return await sample(browser);
    const versions = new Map();
    const old = process.argv.includes('--cache') ? '67c6d3f' : '7987bd7';
    for (const revision of process.argv.includes('--single') ? ['current'] : [old,'current','current',old]) {
      if (!versions.has(revision)) versions.set(revision, await buildVersion(revision));
      await sample(browser, versions.get(revision), revision);
    }
  } finally { await browser.close(); }
}
module.exports = { buildVersion };
if (require.main === module) run().catch(e => {console.error(e);process.exitCode = 1;});
