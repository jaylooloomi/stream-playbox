// Test build only. Expose setup/observation after the real module initializes.
import { build } from 'vite';
import { resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { mkdtempSync, readFileSync } from 'node:fs';
const outDir = mkdtempSync(resolve(tmpdir(), 'ink-feel-'));
await build({
  configFile: false,
  publicDir: false,
  base: '/vtuber-playbox/',
  logLevel: 'error',
  plugins: [
    {
      name: 'feel-probe',
      enforce: 'pre',
      transform(src, id) {
        if (id.endsWith('/games/ink-drop/effects.js')) {
          const play = src.includes('function strike(')
            ? 'strike(event,side)'
            : "effect(event.sent ? 'attack' : event.lines ? 'clear' : 'drop')";
          return (
            src +
            `
window.renderSample=async (event,side)=>{
     audio = new OfflineAudioContext(2,48000,48000);
     enabled=true;quiet=false;fx=audio.createGain();fx.gain.value=.9;fx.connect(audio.destination);
     if(event.margin !== undefined) {
       layers({},true,'orbit');
       layers(event,false,'orbit');
     } else { ${play}; }
     const rendered=await audio.startRendering();
     return [0,1].map(i=>Array.from(rendered.getChannelData(i)));
   }`
          );
        }
        if (!id.endsWith('/games/ink-drop/main.js')) return;
        return src + '\n' + readFileSync('scripts/ink-drop-probe.js', 'utf8');
      },
    },
  ],
  build: {
    outDir,
    emptyOutDir: false,
    rollupOptions: { input: resolve('games/ink-drop/index.html') },
  },
});
console.log(outDir);
