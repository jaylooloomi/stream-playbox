"""Run from repo root. Vite production bundling with the same stream.js counters."""
import base64,json,statistics,subprocess,tempfile,time,sys
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from functools import partial
import psutil
from playtest import GAME,URL,sync_playwright

D=GAME/'checks'
OUT=GAME/'evidence'/'harvest'
OUT.mkdir(exist_ok=True)
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*args): pass

def run(label,seconds):
    global OUT
    if label.startswith('again'):
        OUT=GAME/'evidence'/'again'
        OUT.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(prefix='grain-vite-') as tmp:
        subprocess.run(['node',str(D/'measure.mjs'),tmp,label],check=True)
        with ThreadingHTTPServer(('127.0.0.1',24831),partial(Quiet,directory=tmp)) as server:
            Thread(target=server.serve_forever,daemon=True).start()
            try:
                with sync_playwright() as pw:
                    b=pw.chromium.launch(channel='msedge',headless=False,args=['--window-size=1320,850','--enable-precise-memory-info','--window-position=-2600,0','--disable-features=CalculateNativeWinOcclusion','--disable-backgrounding-occluded-windows'])
                    try: sample(b,label,seconds)
                    finally: b.close()
            finally: server.shutdown()

def sample(b,label,seconds):
    p=b.new_page(viewport={'width':1280,'height':720})
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:print(m.text) if m.type=='error' else None)
    dry=label in ['dry','original']
    record=dry or label in ['before','mix']
    raw=Path(tempfile.gettempdir())/('grain-'+label+('.f32' if dry else '.webm'))
    if record:
        raw.write_bytes(b'')
        def chunk(s):
            with raw.open('ab') as f:f.write(base64.b64decode(s))
        p.expose_function('saveChunk',chunk)
        p.add_init_script(path=str(D/('pcm.js' if dry else 'capture.js')))
    p.goto(URL+'?clean=1&lock=1')
    if label=='vintage':
        p.wait_for_function("!document.querySelector('#play').disabled && document.querySelector('canvas')")
        p.wait_for_timeout(1200)
        p.screenshot(path=str(OUT/'vintage.png'))
        assert not errors,errors
        return
    p.wait_for_function("window.readMetrics && !document.querySelector('#play').disabled")
    if dry:p.evaluate("document.querySelector('#music').value='off'")
    p.keyboard.press('m')
    p.mouse.click(300,200)
    p.keyboard.press('h')
    p.wait_for_timeout(1500)
    cdp=b.new_browser_cdp_session()
    perf=p.context.new_cdp_session(p)
    perf.send('Performance.enable')
    if label=='alloc':
        perf.send('HeapProfiler.startSampling',dict(samplingInterval=16384,includeObjectsCollectedByMajorGC=True,includeObjectsCollectedByMinorGC=True))
    rows=[]
    pictures=[]
    targets=iter((r,i,t) for r in range(1,21) for i,t in enumerate([31.6,32.12,32.52,33.9]))
    target=next(targets) if label in ['final','trial'] else None
    p.evaluate('startMetrics()')
    start=time.monotonic()
    while time.monotonic()-start<seconds:
        due=time.monotonic()+15
        while target and time.monotonic()<due:
            state=p.evaluate('shotAt()')
            r,i,t=target
            if state['round']>r:raise RuntimeError('missed ending')
            wait=(r-state['round'])*37+t-state['clock']
            if wait>0:
                p.wait_for_timeout(max(10,min(due-time.monotonic(),wait*.95)*1000))
                continue
            name=f'{label}-{r:02}-{i}.jpg'
            p.screenshot(path=str(OUT/name),quality=81)
            pictures.append(dict(name=name,**state))
            target=next(targets,None)
        p.wait_for_timeout(max(0,due-time.monotonic())*1000)
        row=p.evaluate('readMetrics()')
        row['rendererMiB']=round(sum(psutil.Process(r['id']).memory_info().private for r in cdp.send('SystemInfo.getProcessInfo')['processInfo'] if r['type']=='renderer' and psutil.pid_exists(r['id']))/1048576,2)
        row['heap']=perf.send('Runtime.getHeapUsage')
        row['dom']=perf.send('Memory.getDOMCounters')
        rows.append(row)
        print(label,row['seconds'],row['round'],row['fps'],row['p95'],row['rendererMiB'],raw.stat().st_size if record else '-',flush=True)
        assert row['watch'] and row['active'] and row['sound'] and row['clean'] and 'GT 710' in row['gpu'] and row['resolution']==[1280,720]
        if label=='before' and len(rows) in [1,2,5,8,12,16,20,24,28,32,36,40,44,48,52,56,60]:
            p.screenshot(path=str(OUT/f"before-{row['seconds']}.jpg"),quality=86)
    hist=p.evaluate('readFrames()')
    if label=='alloc':
        top=[]
        def visit(node,prev):
            frame=node['callFrame']
            name=frame['functionName']+'@'+str(frame['lineNumber'])+':'+str(frame['columnNumber'])
            if node['selfSize']:
                top.append((node['selfSize'],name,prev[-4:]))
            for child in node['children']:visit(child,prev+[name])
        visit(perf.send('HeapProfiler.stopSampling')['profile']['head'],[])
        (OUT/'alloc-top.json').write_text(json.dumps(sorted(top,reverse=True)[:80],indent=2))
    if seconds>=1800:
        # Excluded from the timed run. Do not force collection inside the test.
        def snapshot():
            return dict(heap=perf.send('Runtime.getHeapUsage'),dom=perf.send('Memory.getDOMCounters'),
                rendererMiB=round(sum(psutil.Process(r['id']).memory_info().private for r in cdp.send('SystemInfo.getProcessInfo')['processInfo'] if r['type']=='renderer' and psutil.pid_exists(r['id']))/1048576,2))
        samples=[snapshot()]
        perf.send('HeapProfiler.collectGarbage')
        samples.append(snapshot())
        (OUT/(label+'-gc.json')).write_text(json.dumps(samples,indent=2))
    if pictures:
        (OUT/(label+'-endings.json')).write_text(json.dumps(dict(pictures=pictures,rounds=p.evaluate('finals()'))))
    if dry:
        (OUT/('sources.json' if label=='dry' else 'original-sources.json')).write_text(json.dumps(p.evaluate('audit()')))
    elif record:p.evaluate('stopCapture()')
    durations=[t for t,n in hist for _ in range(n)]
    tail=durations[int(len(durations)*.95):]
    summary={k:row[k] for k in ['seconds','fps','p95','ticks','frames','events','round','gpu','resolution']}
    summary.update(frameP95=tail[0],slow5Mean=statistics.mean(tail),maxFrame=tail[-1],errors=errors)
    if seconds>=1800:
        summary.update(mid=statistics.median(r['rendererMiB'] for r in rows if 300<=r['seconds']<=900),end=statistics.median(r['rendererMiB'] for r in rows if r['seconds']>row['seconds']-600))
    print(summary,flush=True)
    (OUT/(label+'.json')).write_text(json.dumps(dict(summary=summary,hist=hist,rows=rows),ensure_ascii=False),encoding='utf8')
    assert not errors
    if seconds>=1800:assert row['fps']>=(55 if label.startswith('again') else 50) and row['p95']<=6.5 and summary['end']<=summary['mid']*1.05

if __name__=='__main__':
    run(sys.argv[1],int(sys.argv[2]))
