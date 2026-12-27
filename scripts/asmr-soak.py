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
 window.meter=meter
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

def catalog(base):
    """Exercise every built painting and both loop sources without pinned ambience."""
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width': 640, 'height': 360})
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.on('console', lambda m: errors.append(m.text[:200]) if m.type=='error' else None)
        page.on('response', lambda r: errors.append(r.url) if r.status >= 400 else None)
        page.add_init_script(PROBE + """
          window.loops = 0
          window.boundaries = []
          const begin = AudioBufferSourceNode.prototype.start
          AudioBufferSourceNode.prototype.start = function(...args) {
            if (this.loop) {
              loops++
              if(this.loopEnd>0) boundaries.push([this.loopStart,this.buffer.duration-this.loopEnd])
            }
            return begin.apply(this,args)
          }
        """)
        page.goto(base+'/vtuber-playbox/games/asmr/')
        page.click('#play')
        names = set()
        for i in range(1,143):
            number = (i-1)%141+1
            if i > 1:
                page.evaluate("document.querySelector('#next').click()")
            page.wait_for_function("""([n,i])=>{
              const img=document.querySelector('#art img')
              return img?.naturalWidth===1672 && img.naturalHeight===941 && img.src.includes('/'+n+'-') &&
                loops===2*i && document.querySelector('#meta').textContent.includes(String(n).padStart(3,'0'))
            }""",arg=[number,i],timeout=8000)
            names.add(page.inner_text('#title'))
            trims = {1:(.88,0),21:(.24,.56),23:(.32,.64),26:(.72,.24),
                     107:(.44,1.4),108:(.64,1.24),114:(.88,.24),135:(.31,.2)}
            if number in trims:
                bounds=page.evaluate('boundaries.at(-1)')
                assert bounds and all(abs(a-b)<.001 for a,b in zip(bounds,trims[number])), (number,bounds)
            # Old sources stop after 190 ms. Observe only the new preset.
            page.wait_for_timeout(260)
            page.wait_for_function("""()=>{
              const data=new Float32Array(meter.fftSize)
              meter.getFloatTimeDomainData(data)
              return data.some(x=>Math.abs(x)>.00001)
            }""",timeout=6000)
            if i%20==0 or i==142:
                counters=page.evaluate("({textures:stats.textures,peak:stats.peak,lost:stats.lost,loops})")
                print(i,counters,flush=True)
        page.click('#play')
        page.wait_for_timeout(500)
        assert page.evaluate("""()=>{
          const data=new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(data)
          return data.every(x=>Math.abs(x)<.00001)
        }""")
        page.close()
        # Inject errors separately so real errors in the catalog still fail.
        retry=browser.new_page()
        retry.on('pageerror',lambda exc:errors.append(str(exc)))
        attempts={'webp':0,'mp3':0}
        def interrupt(route):
            ext=route.request.url.split('.')[-1]
            attempts[ext]+=1
            if attempts[ext]<=2:
                route.fulfill(status=503,body='temporary failure')
            else:
                route.continue_()
        retry.route('**/1-*.webp',interrupt)
        retry.route('**/purr-*.mp3',interrupt)
        retry.add_init_script("""window.loops=0
          const begin=AudioBufferSourceNode.prototype.start
          AudioBufferSourceNode.prototype.start=function(...args){
            if(this.loop)loops++
            return begin.apply(this,args)
          }""")
        retry.goto(base+'/vtuber-playbox/games/asmr/')
        retry.click('#play')
        retry.wait_for_function("loops===2 && document.querySelector('#art img')?.naturalWidth>0",timeout=10000)
        assert attempts=={'webp':3,'mp3':3},attempts
        print('recovered',attempts)
        browser.close()
        assert len(names)==141 and not errors, (len(names),errors)
        assert not counters['lost'] and counters['peak']<=10, counters

if __name__=='__main__':
    parser=argparse.ArgumentParser()
    parser.add_argument('--seconds',type=int,default=1800)
    parser.add_argument('--catalog',action='store_true')
    args=parser.parse_args()
    with TemporaryDirectory() as temp:
        root=Path(temp)/'vtuber-playbox'
        copytree('dist/assets',root/'assets')
        copytree('dist/games/asmr',root/'games/asmr')
        with ThreadingHTTPServer(('127.0.0.1',0),partial(QuietSite,directory=temp)) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                base='http://127.0.0.1:'+str(server.server_port)
                if args.catalog:
                    catalog(base)
                else:
                    run(base,args.seconds)
            finally:
                server.shutdown()
