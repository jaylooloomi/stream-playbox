"""Run from repository root with Vite, Playwright, psutil and Pillow on Windows."""
import argparse
import io
import json
import time
from pathlib import Path

import psutil
from PIL import Image
from playwright.sync_api import sync_playwright


def run(folder, origin, diagnostics=False, duration=900):
    folder.mkdir(exist_ok=True)
    (folder/'intervals.jsonl').write_text('',encoding='utf8')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=False, args=['--enable-precise-memory-info'])
        cdp = browser.new_browser_cdp_session()
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        monitor = page.context.new_cdp_session(page) if diagnostics else None
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("""
          const raw = WebGL2RenderingContext.prototype.drawArrays
          let stamp=0, previous=0
          const intervals=[]
          let frames=0, painted=0, last=-1, hidden=0, lost=0, changes=0
          WebGL2RenderingContext.prototype.drawArrays=function(...args){
            if(last!==frames){
              last=frames;painted++
              if(previous && stamp>previous) intervals.push(stamp-previous)
              previous=stamp
            }
            return raw.apply(this,args)
          }
          document.addEventListener('visibilitychange',()=>{if(document.hidden) hidden++})
          window.beginSample=()=>{
            const board=document.querySelector('canvas')
            board.addEventListener('webglcontextlost',()=>lost++)
            new MutationObserver(()=>changes++).observe(document.querySelector('#number'),{childList:true})
            const start=performance.now()
            painted=0
            previous=0
            intervals.length=0
            requestAnimationFrame(function tick(now){stamp=now;frames++;requestAnimationFrame(tick)})
            window.readIntervals=()=>intervals.splice(0)
            window.stats=()=>({seconds:(performance.now()-start)/1000,frames,painted,
              hidden,lost,changes,heap:performance.memory.usedJSHeapSize,
              width:board.width,height:board.height,clock:document.querySelector('#clock').textContent})
          }
        """)
        page.goto(origin+'/games/sugar-sand/?quiz=452')
        page.wait_for_selector('canvas')
        info = cdp.send('SystemInfo.getInfo')['gpu']['auxAttributes']['glRenderer']
        print(info, browser.version, flush=True)
        assert 'GT 710' in info
        page.click('#sound')
        page.keyboard.press('h')
        assert page.locator('body.clean').count()
        page.evaluate('beginSample()')
        started = time.monotonic()
        with (folder/'stats.jsonl').open('w', encoding='utf8') as log:
            print(json.dumps(dict(renderer=info,version=browser.version)),file=log)
            for sec in range(1, duration + 1):
                if sec % 3 and sec not in (1, 5, 8, 11, 13, 14, 16):
                    continue
                page.wait_for_timeout(max(0,(started+sec-time.monotonic())*1000))
                if sec % 15 == 0 or sec == 1:
                    data = page.evaluate('stats()')
                    private = {}
                    for proc in cdp.send('SystemInfo.getProcessInfo')['processInfo']:
                        try:
                            key = proc['type']
                            private[key] = private.get(key, 0) + psutil.Process(proc['id']).memory_info().private
                        except psutil.NoSuchProcess:
                            pass
                    data.update(private=private,errors=errors)
                    if monitor:
                        data['v8'] = monitor.send('Runtime.getHeapUsage')
                        data['dom'] = monitor.send('Memory.getDOMCounters')
                    print(json.dumps(data),file=log,flush=True)
                    if sec % 60 == 0 or sec == 1:
                        print(sec,round(data['frames']/data['seconds'],2),data['hidden'],errors,flush=True)
                if sec <= 900:
                    shot = page.screenshot(type='jpeg',quality=91)
                    if sec <= 36:
                        (folder/f'full{sec}.jpg').write_bytes(shot)
                    Image.open(io.BytesIO(shot)).resize((320,180)).save(folder/f'{sec}.jpg',quality=85)
                if sec % 15 == 0:
                    with (folder/'intervals.jsonl').open('a', encoding='utf8') as times:
                        print(json.dumps([round(x,3) for x in page.evaluate('readIntervals()')]),file=times)
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('origin')
    parser.add_argument('--diagnostics', action='store_true', help='Sample V8 heap and DOM counters without forcing collection')
    parser.add_argument('--duration', type=int, choices=(900,1800), default=900)
    args = parser.parse_args()
    run(args.folder, args.origin, args.diagnostics, args.duration)
