"""Run from repository root with Vite, Playwright, psutil and Pillow on Windows. Diagnostics require pywin32."""
import argparse
import csv
import threading
import io
import json
import time
from pathlib import Path

import psutil
from PIL import Image
from playwright.sync_api import sync_playwright


class Monitor:
    def __init__(self,path,ids):
        self.path = path
        self.ids = set(ids)
        self.stop = threading.Event()
        self.thread=threading.Thread(target=self.run,daemon=True)
        self.thread.start()
    def run(self):
        import win32pdh as pdh
        q=pdh.OpenQuery()
        counter=pdh.AddCounter(q,r'\GPU Engine(*)\Utilization Percentage')
        pdh.CollectQueryData(q)
        procs=[psutil.Process(pid) for pid in self.ids if psutil.pid_exists(pid)]
        psutil.cpu_percent()
        for p in procs:p.cpu_percent()
        start=time.monotonic()
        with self.path.open('w',newline='') as f:
            w=csv.writer(f,lineterminator='\n')
            w.writerow(['sec','cpu','gpu3d','external_cpu','external_gpu3d'])
            while not self.stop.wait(1):
                try:
                    pdh.CollectQueryData(q)
                    vals=pdh.GetFormattedCounterArray(counter,pdh.PDH_FMT_DOUBLE)
                except pdh.error:
                    continue
                gpu=own=0
                for k,v in vals.items():
                    if '_engtype_3D' not in k:continue
                    gpu+=v
                    if int(k.split('_')[1]) in self.ids:own+=v
                cpu=psutil.cpu_percent()
                used=0
                for proc in procs:
                    try:used+=proc.cpu_percent()/psutil.cpu_count()
                    except psutil.NoSuchProcess:pass
                w.writerow([round(time.monotonic()-start,2),cpu,round(gpu,2),round(max(0,cpu-used),2),round(max(0,gpu-own),2)])
                f.flush()
        pdh.CloseQuery(q)
    def close(self):
        self.stop.set()
        self.thread.join()

def run(folder, origin, diagnostics=False, duration=900, disable=None):
    folder.mkdir(exist_ok=True)
    (folder/'intervals.jsonl').write_text('',encoding='utf8')
    (folder/'phases.jsonl').write_text('',encoding='utf8')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(headless=False, args=['--enable-precise-memory-info'])
        cdp = browser.new_browser_cdp_session()
        page = browser.new_page(viewport={'width': 1280, 'height': 720})
        monitor = page.context.new_cdp_session(page) if diagnostics else None
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.add_init_script("""
          // Register before the game so each draw gets its own RAF timestamp.
          const gl=WebGL2RenderingContext.prototype
          const raw=gl.drawArrays, locationOf=gl.getUniformLocation, set=gl.uniform1f
          const lens=new WeakSet()
          gl.getUniformLocation=function(program,name){
            const loc=locationOf.call(this,program,name)
            if(loc && name==='zoom')lens.add(loc)
            return loc
          }
          let zoom=1
          gl.uniform1f=function(loc,value){
            if(lens.has(loc))zoom=value
            return set.call(this,loc,value)
          }
          const intervals=[], phases=[]
          let frames=0, painted=0, last=-1, hidden=0, lost=0, changes=0
          let stamp=0, previous=0, measured=false, startOfRound=0, cleared=false
          let timer, tickStart=0, previousDraw=0
          requestAnimationFrame(function tick(now){
            stamp=now
            tickStart=performance.now()
            if(measured)frames++
            requestAnimationFrame(tick)
          })
          gl.drawArrays=function(...args){
            if(measured && last!==frames){
              const draw=performance.now()
              const gap=stamp-previous
              const skipped=frames-last-1
              // Idle is only possible on the unattended revealed board.
              // A long RAF without intervening callbacks is still a stall.
              const idle=skipped>0 && timer.hidden && !cleared
              if(idle)cleared=true
              const phase=idle?'hold':stamp-startOfRound<250?'change':
                cleared?'sweep':timer.hidden?'reveal':zoom>1.25?'macro':'write'
              if(previous && gap>0){
                intervals.push(gap)
                phases.push([phase,+gap.toFixed(3),+(draw-previousDraw).toFixed(3),
                  +(draw-tickStart).toFixed(3),skipped,changes,stamp, timer.style.transform,zoom])
              }
              last=frames
              painted++
              previous=stamp
              previousDraw=draw
            }
            return raw.apply(this,args)
          }
          document.addEventListener('visibilitychange',()=>{if(document.hidden) hidden++})
          window.beginSample=()=>{
            const board=document.querySelector('canvas')
            board.addEventListener('webglcontextlost',()=>lost++)
            timer=document.querySelector('#timer')
            startOfRound=stamp
            measured=true
            new MutationObserver(()=>{
              changes++;startOfRound=stamp;cleared=false
            }).observe(document.querySelector('#number'),{childList:true})
            const start=performance.now()
            painted=0
            previous=0
            intervals.length=0
            window.readPhases=()=>phases.splice(0)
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
        off={'stamp':'#keeps,#flower[data-stamp]::after{visibility:hidden!important}','frame':'body.quiz[data-opening] section,.quiz[data-opening] #prize{border-color:#855!important}','tap':'.tap-here::after{display:none!important}','price':'#prize{visibility:hidden!important}'}
        if disable: page.add_style_tag(content=off[disable])
        page.evaluate('beginSample()')
        meter=Monitor(folder/'load.csv',[p['id'] for p in cdp.send('SystemInfo.getProcessInfo')['processInfo']]) if diagnostics else None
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
                    with (folder/'phases.jsonl').open('a', encoding='utf8') as phases:
                        print(json.dumps(page.evaluate('readPhases()')),file=phases)
                    with (folder/'intervals.jsonl').open('a', encoding='utf8') as times:
                        print(json.dumps([round(x,3) for x in page.evaluate('readIntervals()')]),file=times)
        if meter: meter.close()
        browser.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('folder', type=Path)
    parser.add_argument('origin')
    parser.add_argument('--diagnostics', action='store_true', help='Sample V8 heap and DOM counters without forcing collection')
    parser.add_argument('--duration', type=int, choices=(120,300,900,1800), default=900)
    parser.add_argument('--disable', choices=('stamp','frame','tap','price'), help='Single visual ablation')
    args = parser.parse_args()
    run(args.folder, args.origin, args.diagnostics, args.duration, args.disable)
