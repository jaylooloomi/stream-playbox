"""Probe 100 result/replay/new-game transitions with compressed game time.

Pass the probe build directory, the output JSONL file, and optionally
--gpu (DXGI Present) or --gpu-details (also trace Chrome utility tasks).
Both tracing modes require ijson. --load also samples Windows GPU engines with pywin32. Run from the repository root.
"""

import json
import runpy
import statistics
import sys
import threading
import time
from pathlib import Path

import psutil
from playwright.sync_api import sync_playwright

qa = runpy.run_path("scripts/ink-drop-stream.py")
root = Path(sys.argv[1]).resolve()
dest = Path(sys.argv[2])


def route(req):
    url = req.request.url.split("?")[0]
    if url.startswith(qa["BASE"]):
        file = (root / url[len(qa["BASE"]) :]).resolve()
        if file.is_dir():
            file = file / "index.html"
        if root in file.parents and file.is_file():
            return req.fulfill(path=str(file))
        if url.startswith(qa["BASE"] + "assets/") or url.endswith("games/ink-drop/"):
            return req.abort()
    qa["local_asset"](req)


# RAF is native. Only change the time supplied to the game's callback.
probe = """
let seed=37, clock, prev, lastState='', prevCallback;
window.timeline=[];window.completed=0;window.replays=0;
window.nextSeedPK=()=>seed++;
window.markPK=(name,t)=>timeline.push([t,name,performance.now()-t]);
window.measurePK=(name,fn)=>{let t=performance.now();try{return fn()}finally{markPK(name,t)}};
new PerformanceObserver(list=>list.getEntries().forEach(e=>timeline.push([e.startTime,'longtask',e.duration]))).observe({type:'longtask'});
if(PerformanceObserver.supportedEntryTypes.includes('long-animation-frame'))
 new PerformanceObserver(list=>list.getEntries().forEach(e=>timeline.push([e.startTime,'longframe',e.duration,e.blockingDuration,e.renderStart,e.styleAndLayoutStart]))).observe({type:'long-animation-frame'});
const raf=requestAnimationFrame.bind(window);
window.requestAnimationFrame=fn=>raf(t=>{
 const entry=performance.now();
 clock??=t;
 const result=document.querySelector('#result');
 clock+=!window.readyPK?16:result?.textContent?125:1000;
 fn(clock);
 const stage=document.body.classList.contains('replaying')?'replay':result?.textContent?'result':'live';
 const round=+document.querySelector('#round').textContent.split(' ').at(-1);
 if(stage!==lastState){
  timeline.push([entry,'phase:'+stage,round]);
  if(stage==='replay')replays++;
  if(stage==='live')completed=round-1;
  lastState=stage;
 }
 timeline.push([entry,'frame',t-(prev??t),performance.now()-entry,stage,round,entry-(prevCallback??entry)]);
 prev=t;prevCallback=entry;
});
"""

with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=False,
        args=["--window-size=1320,840", "--disable-backgrounding-occluded-windows"],
    )
    a = b.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.add_init_script(probe)
    a.context.route("**/*", route)
    a.goto(qa["BASE"] + "games/ink-drop/?clean=1&qr=1", wait_until="networkidle")
    print(
        a.evaluate(
            """()=>{const gl=document.querySelector('#arena canvas').getContext('webgl2');return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}"""
        ),
        flush=True,
    )
    a.keyboard.press("m")
    a.wait_for_timeout(1500)
    assert a.evaluate(
        "timeline.some(e=>e[1]==='draw') && timeline.some(e=>e[1]==='qr')"
    ), "Missing probes"
    origin = a.evaluate("performance.timeOrigin")
    system = []
    gpu_load = []
    probes = runpy.run_path("scripts/ink-drop-trace.py")
    if "--load" in sys.argv:
        sample, cleanup = probes["gpu_sampler"](b, origin)
    else:
        sample = cleanup = None
    stop = threading.Event()

    def monitor():
        psutil.cpu_percent()
        while not stop.wait(0.1):
            if sample:
                gpu_load.append(sample())
            if len(system) % 10 == 0:
                mem = psutil.virtual_memory().percent
            system.append(
                [time.time() * 1000 - origin, "system", psutil.cpu_percent(), mem]
            )

    worker = threading.Thread(target=monitor, daemon=True)
    worker.start()
    details = "--gpu-details" in sys.argv
    trace = "--gpu" in sys.argv or details
    if trace:
        finish_trace = probes["begin"](b, a, details=details)
    a.evaluate("window.readyPK=true")
    try:
        for i in range(10, 101, 10):
            a.wait_for_function("n=>completed>=n", arg=i, polling=60, timeout=180000)
            print("completed", i, flush=True)
        events, completed, replays = a.evaluate("[timeline,completed,replays]")
        if trace:
            stop.set()
            events.extend(finish_trace())
    finally:
        stop.set()
        worker.join()
        if cleanup:
            cleanup()
        b.close()
    assert not errors, errors[:4]
    assert completed >= 100 and replays >= 100
    events.sort()
    first = next(e[0] for e in events if e[1] == "phase:result")
    end = next(e[0] for e in events if e[1] == "phase:live" and e[2] == 101)
    rows = sorted(events + system + gpu_load)
    with dest.open("w") as f:
        for row in rows:
            f.write(
                json.dumps([round(x, 3) if isinstance(x, float) else x for x in row])
                + "\n"
            )
    if sample:
        assert gpu_load and gpu_load[-1][0] >= end - 1000
        print(
            "PDH holes",
            sum(r[1] == "gpuMissing" for r in gpu_load),
            "of",
            len(gpu_load),
        )
    print("100 cycles, wall seconds after first result", round((end - first) / 1000, 2))

    def stats(name, vals):
        if vals:
            print(
                name,
                len(vals),
                "mean/p95/max",
                *[
                    round(x, 2)
                    for x in [
                        statistics.mean(vals),
                        sorted(vals)[int(len(vals) * 0.95)],
                        max(vals),
                    ]
                ],
                ">100",
                sum(x > 100 for x in vals),
            )

    for key in [
        "present",
        "GetDeviceAndPerformanceInfo",
        "draw",
        "clip",
        "sample",
        "finish",
        "puzzle",
        "qr",
        "qrWait",
        "music:brush",
        "music:orbit",
        "music:sprint",
        "replay",
        "start",
        "system",
        "longtask",
        "longframe",
    ]:
        stats(key, [r[2] for r in rows if first <= r[0] <= end and r[1] == key])
    frames = [r for r in rows if r[1] == "frame" and first <= r[0] <= end]
    for i in [2, 3, 6]:
        stats("frame " + str(i), [r[i] for r in frames])
    for phase in ["result", "replay", "live"]:
        stats(phase, [r[2] for r in frames if r[4] == phase])
