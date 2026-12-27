"""Run from repository root with Vite, Playwright, psutil and Pillow on Windows."""
import argparse
import io
import json
import time
from pathlib import Path

import psutil
from PIL import Image
from playwright.sync_api import sync_playwright


def run(folder, origin, diagnostics=False):
    folder.mkdir(exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=False, args=['--enable-precise-memory-info'])
        cdp = browser.new_browser_cdp_session()
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        monitor = page.context.new_cdp_session(page) if diagnostics else None
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("""
          const raw = WebGL2RenderingContext.prototype.drawArrays
          let frames=0, painted=0, last=-1, hidden=0, lost=0, changes=0
          WebGL2RenderingContext.prototype.drawArrays=function(...args){
            if(last!==frames){last=frames;painted++}
            return raw.apply(this,args)
          }
          document.addEventListener('visibilitychange',()=>{if(document.hidden) hidden++})
          window.beginSample=()=>{
            const board=document.querySelector('canvas')
            board.addEventListener('webglcontextlost',()=>lost++)
            new MutationObserver(()=>changes++).observe(document.querySelector('#number'),{childList:true})
            const start=performance.now()
            painted=0
            requestAnimationFrame(function tick(){frames++;requestAnimationFrame(tick)})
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
            for sec in range(1, 901):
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
                if sec <= 600:
                    shot = page.screenshot(type='jpeg',quality=91)
                    if sec <= 36:
                        (folder/f'full{sec}.jpg').write_bytes(shot)
                    Image.open(io.BytesIO(shot)).resize((320,180)).save(folder/f'{sec}.jpg',quality=85)
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('origin')
    parser.add_argument('--diagnostics', action='store_true', help='Sample V8 heap and DOM counters without forcing collection')
    args = parser.parse_args()
    run(args.folder, args.origin, args.diagnostics)
