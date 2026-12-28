// Run from the repository root after npm run build. Only the first five seconds
// of the production quiz are used. The file never sends participant responses.
import fs from 'node:fs';
import path from 'node:path';
import { buildSync } from 'esbuild';

const root = process.argv[2] ?? 'dist';
const output = process.argv[3] ?? 'first-look.html';
const file = (url) => path.join(root, url);
let html = fs.readFileSync(file('games/sugar-sand/index.html'), 'utf8');
const entry = html.match(/<script[^>]+src="([^"]+)"[^>]*><\/script>/);
const style = html.match(/<link rel="stylesheet"[^>]+href="([^"]+)"[^>]*>/);
if (!entry || !style) throw new Error('Expected Vite production entry with default base path');
const js = buildSync({
  entryPoints: [file(entry[1])],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
  define: {
    'location.search': JSON.stringify('?quiz=452&clean=1'),
    localStorage: 'testStorage',
    'window.localStorage': 'testStorage',
  },
}).outputFiles[0].text;
html = html
  .replace(entry[0], '')
  .replace(/<link rel="modulepreload".*?>/g, '')
  .replace(style[0], () => '<style>' + fs.readFileSync(file(style[1]), 'utf8') + '</style>')
  .replace(/<title>.*?<\/title>/, '<title>五秒觀察</title>')
  .replace(/<\/html>\s*$/, '');
const page = `
<style>
#firstLook {position:fixed;inset:0;z-index:999;display:grid;place-items:center;background:#f7ecda;color:#452d24;padding:1em;overflow:auto}
#firstLook[hidden], #firstLook [hidden]{display:none!important}
#firstLook form{display:grid;gap:1em;width:min(90vw,420px)}
#firstLook textarea{padding:12px;resize:vertical;font:inherit;border-radius:12px}
#firstLook button{background:#683e32;color:#fff;font-size:18px}
</style>
<div id="firstLook">
  <button id="beginLook">開始觀看五秒</button>
  <form hidden id="observation">
    <label for="reply">剛才的畫面裡，你覺得自己可以做什麼？</label>
    <textarea id="reply" rows="3" maxlength="150" required placeholder="不確定也可以，請勿填寫個人資料"></textarea>
    <button>顯示本機結果</button>
    <small>不會上傳或儲存資料。重新整理即可清除。</small>
  </form>
  <textarea id="localResult" rows="6" cols="30" readonly hidden aria-label="本機結果"></textarea>
</div>
<script>
const surface=document.querySelector('main');
surface.inert=true;
window.firstLookReady = new Promise(resolve=>{
  const panel=document.getElementById('firstLook');
  const begin=document.getElementById('beginLook');
  const form=document.getElementById('observation');
  const result=document.getElementById('localResult');
  let started=0, first=null, valid=true;
  function finish(){
    if(!started) return;
    started=0;
    surface.inert=true;
    document.querySelector('#play')?.click();
    panel.hidden=false;
    form.hidden=false;
    document.querySelector('#reply').focus();
  }
  function record(method){
    const ms=Math.round(performance.now()-started);
    if(started && !first && ms<=5000) first={method,ms};
  }
  document.addEventListener('click',e=>{
    if(e.target.closest('nav button:not([disabled])')) record('選項');
  },true);
  document.addEventListener('keydown',e=>{
    if(started && /^[1-6]$/.test(e.key) && !e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey) record('數字鍵');
    if(started && !/^[1-6]$/.test(e.key)) e.stopImmediatePropagation();
    if(!started)e.stopImmediatePropagation();
  },true);
  document.addEventListener('visibilitychange',()=>{
    if(started && document.hidden){valid=false;finish()}
  });
  window.addEventListener('error',()=>{
    if(!started && form.hidden) panel.textContent='無法啟動，請檢查瀏覽器是否支援 WebGL 2。';
  });
  begin.onclick=()=>{
    begin.hidden=true;
    resolve();
    requestAnimationFrame(()=>requestAnimationFrame(()=>{
      if (!document.querySelector('canvas') || !document.body.classList.contains('quiz')) {
        panel.textContent='畫面無法啟動，請勿採計。';
        return;
      }
      surface.inert=false;
      panel.hidden=true;
      started=performance.now();
      setTimeout(finish,5000);
    }));
  };
  form.onsubmit=e=>{
    e.preventDefault();
    const note=document.getElementById('reply').value.trim();
    if(!note)return;
    form.hidden=true;
    result.hidden=false;
    result.value=JSON.stringify({valid,first,observation:note},null,2);
    result.select();
  };
});
</script>
<script type="module">
const testStorage = { getItem:()=>null, setItem:()=>{} };
await window.firstLookReady;
`;
const safe = js.replace(/<\/script/gi, '<\\/script');
const license = fs.readFileSync('node_modules/three/LICENSE', 'utf8');
fs.writeFileSync(output, html + '<!--\n' + license + '\n-->' + page + safe + '\n</script>\n</html>\n');
