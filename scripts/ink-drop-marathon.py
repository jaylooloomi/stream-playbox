"""30 min exhibition, release bundle with the first ten deck seeds pinned."""

import json
import runpy
import sys
from pathlib import Path

import psutil
from playwright.sync_api import sync_playwright

d = Path(sys.argv[1])
lib = runpy.run_path("scripts/ink-drop-impact-run.py")
with sync_playwright() as pw:
    b = lib["launch"](pw)
    a = b.new_page(viewport={"width": 1280, "height": 720})
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    lib["bind"](
        a,
        """let counter=37;
 window.deck=()=>counter<=46?counter++:Math.floor(Math.random()*4294967296);
 let connect=AudioNode.prototype.connect;
 AudioNode.prototype.connect=function(n,...args){
 if(n===this.context.destination)window.ctx=this.context;
 return connect.call(this,n,...args)
 };
 window.frames=[];window.historyPK=[];window.results=[];window.measure=()=>{
 let prev,round;
 window.originPK=performance.now();
 function monitor(t){
 if(prev)frames.push(+(t-prev).toFixed(3));prev=t;
 const now=+document.querySelector('#round').textContent.split(' ').at(-1);
 if(now!==round){historyPK.push([now,Math.round(t-originPK)]);round=now;}
 const banner=document.querySelector('#result');
 const result=banner.textContent;
 if(result&&results.at(-1)?.[0]!==now)results.push([now,banner.innerText,...[...document.querySelectorAll('.record b')].map(b=>Number(b.textContent))]);

 requestAnimationFrame(monitor);
 }
 requestAnimationFrame(monitor);
 }""",
    )
    a.goto(lib["q"]["BASE"] + "games/ink-drop/?clean=1", wait_until="networkidle")
    a.keyboard.press("m")
    a.wait_for_function("window.ctx?.state==='running'")
    gpu = a.evaluate(
        """()=>{const gl=document.querySelector('#arena canvas').getContext('webgl2');measure();return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),innerWidth,innerHeight]}"""
    )
    print(gpu, flush=True)
    assert "GT 710" in gpu[0] and gpu[1:] == [1280, 720]
    c = a.context.new_cdp_session(a)
    system = b.new_browser_cdp_session()
    samples = []
    captured = set()
    total = count = 0
    for minute in range(5, 31, 5):
        while True:
            elapsed, number, timer, finished = a.evaluate(
                """[performance.now()-originPK,historyPK.at(-1)?.[0]||0,document.querySelector('#time').textContent,!!document.querySelector('#result').textContent]"""
            )
            if elapsed >= minute * 60000:
                break
            if 1 <= number <= 10:
                shot = None
                if finished:
                    shot = f"end{number}"
                elif timer == "0:08":
                    shot = f"live{number}"
                elif number in (4, 6, 9, 10) and timer == "0:59":
                    shot = f"streak{number}"
                if shot and shot not in captured:
                    lib["snap"](a, shot)
                    captured.add(shot)
                    print(shot, round(elapsed), flush=True)
            a.wait_for_timeout(300 if number <= 10 else 900)
        frames, rounds, results, sound, vis = a.evaluate(
            "[frames.splice(0),historyPK,results,ctx.state,document.visibilityState]"
        )
        assert sound == "running" and vis == "visible"
        assert [r[0] for r in rounds] == list(range(1, len(rounds) + 1))
        private = {}
        for proc in system.send("SystemInfo.getProcessInfo")["processInfo"]:
            kind = proc["type"]
            if kind not in ("renderer", "GPU"):
                continue
            try:
                private[kind] = round(
                    private.get(kind, 0)
                    + psutil.Process(proc["id"]).memory_info().private / 1e6,
                    2,
                )
            except psutil.NoSuchProcess:
                pass
        before = c.send("Runtime.getHeapUsage")["usedSize"]
        c.send("HeapProfiler.collectGarbage")
        after = c.send("Runtime.getHeapUsage")["usedSize"]
        frames.sort()
        duration = sum(frames)
        total += duration
        count += len(frames)
        rec = {
            "minute": minute,
            "round": len(rounds),
            "sound": sound,
            "frames": len(frames),
            "fps": round(len(frames) * 1000 / duration, 2),
            "mean": round(duration / len(frames), 3),
            "p95": frames[int(len(frames) * 0.95)],
            "max": frames[-1],
            "heapMB": [round(before / 1e6, 2), round(after / 1e6, 2)],
            "privateMB": private,
        }
        samples.append(rec)
        print(rec, flush=True)
        (d / "run.json").write_text(
            json.dumps(
                {
                    "gpu": gpu,
                    "fps": round(count * 1000 / total, 2),
                    "seconds": total / 1000,
                    "samples": samples,
                    "rounds": rounds,
                    "results": results,
                },
                ensure_ascii=False,
                indent=1,
            ),
            "utf8",
        )
        lib["snap"](a, "minute" + str(minute))
    assert not errors, errors[:2]
    b.close()
