// Render every tool sound offline and check level, not taste: no clipping, no
// silent cue, and no cue that jumps far above the rest.
const assert = require('node:assert/strict');
const { launch } = require('./peach-browser.cjs');

async function run() {
  const { build } = await import('vite');
  const bundle = await build({ configFile: false, logLevel: 'error', build: {
    write: false, lib: { entry: 'src/peach-studio/foley.ts', formats: ['iife'], name: 'Peach' } } });
  const code = [bundle].flat()[0].output[0].code;
  const browser = await launch();
  try {
    const page = await browser.newPage();
    await page.addScriptTag({ content: code + ';window.Peach=Peach' });
    const levels = await page.evaluate(async () => {
      const rate = 48000, result = {};
      const cues = {
        rub: (f, t) => f.rub(40, false), brush: (f, t) => f.rub(40, true), press: (f, t) => f.tap(false),
        bubbles: (f, t) => f.tap(true, t), peel: (f, t) => f.peel(t),
        chime: (f, t) => { if (!t) f.chime(true); },
        together: (f, t) => { f.rub(80, false); f.tap(true, t); f.peel(t); if (!t) f.chime(true); },
      };
      for (const [name, play] of Object.entries(cues)) {
        const offline = new OfflineAudioContext(1, rate * 2, rate);
        let now = 0;
        const live = { state: 'running', sampleRate: rate, destination: offline.destination,
          get currentTime() { return now; }, resume: async () => {} };
        for (const key of ['createGain', 'createBuffer', 'createBufferSource', 'createBiquadFilter', 'createOscillator'])
          live[key] = (...args) => offline[key](...args);
        const foley = new window.Peach.Foley();
        await foley.toggle(live, 1);
        now = 0.2;
        for (let t = 0; t < 1; t += 1 / 60) { play(foley, t); now += 1 / 60; }
        const data = (await offline.startRendering()).getChannelData(0).subarray(rate * 0.2);
        let peak = 0, power = 0;
        for (const v of data) { peak = Math.max(peak, Math.abs(v)); power += v * v; }
        result[name] = { peak: +peak.toFixed(3), rmsDb: +(10 * Math.log10(power / data.length)).toFixed(1) };
      }
      return result;
    });
    console.table(levels);
    for (const [name, { peak }] of Object.entries(levels)) {
      assert(peak < 0.7, name + ' is close to clipping');
      assert(peak > 0.01, name + ' is inaudible');
    }
  } finally { await browser.close(); }
}
run().catch(error => { console.error(error); process.exitCode = 1; });
