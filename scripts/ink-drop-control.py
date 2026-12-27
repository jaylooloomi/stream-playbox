import argparse
import json
import runpy
import time
from pathlib import Path

import psutil
from playwright.sync_api import sync_playwright

parser = argparse.ArgumentParser(
    description="Run 190 seconds of native Chrome frames without any game code."
)
parser.add_argument("output", type=Path)
parser.add_argument("--webgl", action="store_true")
parser.add_argument(
    "--gpu",
    action="store_true",
    help="Trace DXGI and browser utility work between seconds 170 and 190",
)
args = parser.parse_args()
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=False,
        args=["--window-size=1320,840", "--disable-backgrounding-occluded-windows"],
    )
    a = b.new_page(viewport={"width": 1280, "height": 720})
    if args.webgl:
        a.route(
            "**/*",
            lambda r: r.fulfill(
                content_type="text/html",
                body='<body style="margin:0"><canvas width=1280 height=720></canvas></body>',
            ),
        )
        a.goto(
            "https://jaylooloomi.github.io/vtuber-playbox/games/ink-drop/?clean=1&qr=1"
        )
    a.evaluate(
        """webgl=>{
 let gl; if(webgl){
 gl=document.querySelector("canvas").getContext("webgl2",{alpha:true,antialias:false});
 const ext=gl.getExtension("WEBGL_debug_renderer_info");window.gpu=gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);

 }
 window.entries=[];window.n=0;
 for(const type of ['longtask','long-animation-frame'])new PerformanceObserver(l=>l.getEntries().forEach(e=>entries.push([e.startTime,type,e.duration,e.blockingDuration,e.renderStart]))).observe({type});
 let prev,last;
 function frame(t){
 const now=performance.now();n++;
 if(gl){gl.clearColor(0.02,0.05,0.12+0.03*Math.sin(now/900),1);gl.clear(gl.COLOR_BUFFER_BIT); }
 if(t-prev>50||now-last>50||t>179900&&t<181500) entries.push([now,'frame',t-prev,now-last,document.visibilityState]);
 last=now;prev=t;requestAnimationFrame(frame)
 }
 requestAnimationFrame(frame)
 }""",
        args.webgl,
    )
    print(a.evaluate("window.gpu"), flush=True)
    origin = a.evaluate("performance.timeOrigin")
    sys = b.new_browser_cdp_session()
    finish_trace = None
    samples = []
    psutil.cpu_percent()
    while (t := time.time() * 1000 - origin) < 190000:
        if 170000 <= t <= 187000:
            if args.gpu and finish_trace is None:
                finish_trace = runpy.run_path("scripts/ink-drop-trace.py")["begin"](
                    b, a, details=True
                )
            processes = sys.send("SystemInfo.getProcessInfo")["processInfo"]
            samples.append(
                [
                    t,
                    "system",
                    psutil.cpu_percent(),
                    sum(s["cpuTime"] for s in processes),
                ]
            )
        time.sleep(0.1 if t > 169000 else 1)
    rows, n = a.evaluate("[entries,n]")
    if finish_trace:
        rows.extend(finish_trace())
    b.close()
    print(n, [r for r in rows if r[1] == "frame" and r[2] > 100][:8])
    args.output.write_text(
        "".join(
            json.dumps([round(v, 3) if isinstance(v, float) else v for v in row]) + "\n"
            for row in sorted(rows + samples)
        )
    )
