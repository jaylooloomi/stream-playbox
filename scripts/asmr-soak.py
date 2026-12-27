"""Run from the repository root after a Pages build. Requires Playwright Chromium."""
import argparse
import json
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from tempfile import TemporaryDirectory
from shutil import copytree
from playwright.sync_api import sync_playwright

class QuietSite(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass

PROBE = """
const stats = window.stats = {textures:0, peak:0, lost:0, draws:0, silent:0, samples:0, tracks:[]}
const prototype = WebGL2RenderingContext.prototype
for(const method of ['createTexture','deleteTexture','clear']){
 const original=prototype[method]
 prototype[method]=function(...args){
  if(method==='createTexture')stats.peak=Math.max(stats.peak,++stats.textures)
  if(method==='deleteTexture')stats.textures--
  if(method==='clear')stats.draws++
  return original.apply(this,args)
 }
}
document.addEventListener('webglcontextlost',()=>stats.lost++,true)
const original=AudioContext.prototype.createAnalyser
AudioContext.prototype.createAnalyser=function(){
 const meter=original.call(this)
 const data=new Float32Array(256)
 setInterval(()=>{
  meter.getFloatTimeDomainData(data)
  stats.samples++
  if(!data.some(x=>Math.abs(x)>.00001))stats.silent++
  const id=document.querySelector('#meta').textContent.split('/')[0].slice(-4).trim()
  if(stats.tracks.at(-1)!==id)stats.tracks.push(id)
 },1000)
 return meter
}
"""

def run(base, seconds):
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':375,'height':667}, device_scale_factor=2)
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.on('console', lambda m: errors.append(m.text[:200]) if m.type=='error' else None)
        page.add_init_script(PROBE)
        page.goto(base+'/vtuber-playbox/games/asmr/?mix=106-78,21-42,24-20')
        page.click('#auto')
        started=time.monotonic()
        while True:
            elapsed=time.monotonic()-started
            result=page.evaluate('''()=>({...stats,heap:performance.memory.usedJSHeapSize})''')
            print(json.dumps(dict(seconds=round(elapsed,1),errors=errors,**result)),flush=True)
            if elapsed>=seconds:
                break
            page.wait_for_timeout(min(60000,(seconds-elapsed)*1000))
        page.click('#play')
        browser.close()
        assert not errors and not result['lost'] and result['draws']>0
        assert result['peak']<=10
        assert len(result['tracks'])>=max(1,int(seconds/21))
        assert result['samples']>=seconds*.9 and result['silent']<=result['samples']*.02

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--seconds',type=int,default=1800)
    args=parser.parse_args()
    with TemporaryDirectory() as temp:
        root=Path(temp)/'vtuber-playbox'
        copytree('dist/assets',root/'assets')
        copytree('dist/games/asmr',root/'games/asmr')
        with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietSite,directory=temp)) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                run('http://127.0.0.1:'+str(server.server_port),args.seconds)
            finally:
                server.shutdown()
