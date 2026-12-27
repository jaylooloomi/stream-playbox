"""Run from repository root with a fresh output directory. Requires Playwright, Chrome, psutil and the stream test dependencies."""

import json
import runpy
import statistics
import sys
import time
from pathlib import Path

import psutil
from playwright.sync_api import sync_playwright

d = Path(sys.argv[1])
d.mkdir(parents=True, exist_ok=True)
q = runpy.run_path("scripts/ink-drop-stream.py")
with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=False,
        args=[
            "--window-size=1330,830",
            "--disable-backgrounding-occluded-windows",
            "--disable-renderer-backgrounding",
        ],
    )
    a = b.new_page(viewport={"width": 1280, "height": 720})
    a.route("**/*", q["local_asset"])
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.add_init_script(
        "let last;window.framesPK=[];function watch(t){if(last)framesPK.push(t-last);last=t;requestAnimationFrame(watch)}requestAnimationFrame(watch)"
    )
    a.goto(q["BASE"] + "games/ink-drop/", wait_until="networkidle")
    device = a.evaluate("""()=>{
        const g=document.querySelector('#arena canvas').getContext('webgl2');
        const ext=g.getExtension('WEBGL_debug_renderer_info');
        return [g.getParameter(ext.UNMASKED_RENDERER_WEBGL),innerWidth,innerHeight,document.visibilityState]
    }""")
    print(device, flush=True)
    assert "GT 710" in device[0] and device[1:] == [1280, 720, "visible"]
    c = a.context.new_cdp_session(a)

    def shot(name):
        a.screenshot(path=str(d / (name + ".jpg")), quality=83)

    target = d / "soak"
    target.mkdir()
    a.keyboard.press("m")
    a.wait_for_timeout(2000)
    system = b.new_browser_cdp_session()

    def memory():
        private = {}
        for proc in system.send("SystemInfo.getProcessInfo")["processInfo"]:
            if proc["type"] not in ("renderer", "GPU"):
                continue
            try:
                kind = proc["type"]
                private[kind] = round(
                    private.get(kind, 0)
                    + psutil.Process(proc["id"]).memory_info().private / 1e6,
                    2,
                )
            except psutil.NoSuchProcess:
                pass
        before = round(c.send("Runtime.getHeapUsage")["usedSize"] / 1e6, 2)
        c.send("HeapProfiler.collectGarbage")
        return [
            round(c.send("Runtime.getHeapUsage")["usedSize"] / 1e6, 2),
            c.send("Memory.getDOMCounters"),
            before,
            private,
        ]

    initial = memory()
    print("warmup", initial, flush=True)
    (target / "warmup.json").write_text(json.dumps([device, initial]), encoding="utf8")
    a.evaluate("framesPK.length=0")
    start = lastChange = time.monotonic()
    deadline = 300
    last = None
    lastRound = 0
    oldest = 0
    while True:
        state = a.evaluate(
            """()=>['#round','#time','#lead','.stats','.message','.warning','#result'].map(s=>[...document.querySelectorAll(s)].map(e=>e.innerText)).concat([document.visibilityState,document.querySelector('#arena canvas').getContext('webgl2').isContextLost()])"""
        )
        elapsed = time.monotonic() - start
        r = int(state[0][0].split()[-1])
        if state[-2:] != ["visible", False]:
            raise RuntimeError("page hidden or graphics context lost")
        if not lastRound <= r <= lastRound + 1:
            raise RuntimeError("unexpected round change")
        if elapsed - lastChange > 30:
            raise RuntimeError("clock did not change for 30s")
        if state != last:
            if last and last[1] != state[1]:
                oldest = max(oldest, elapsed - lastChange)
                lastChange = elapsed
            with open(target / "after.jsonl", "a", encoding="utf8") as f:
                print(
                    json.dumps([round(elapsed, 2), state], ensure_ascii=False), file=f
                )
            if r <= 10 and (not last or state[5] != last[5] and any(state[5])):
                shot(f"new{r}-{int(elapsed)}")
            if r != lastRound:
                print("round", r, round(elapsed), flush=True)
                lastRound = r
            last = state
        if elapsed >= deadline:
            dt = a.evaluate("framesPK.splice(0)")
            with open(target / "frames.jsonl", "a") as f:
                print(json.dumps([round(delta, 3) for delta in dt]), file=f)
            dt.sort()
            rec = [
                round(elapsed, 2),
                r,
                len(dt),
                round(1000 / statistics.mean(dt), 2),
                round(statistics.mean(dt), 2),
                round(dt[int(len(dt) * 0.95)], 2),
                round(statistics.mean(dt[int(len(dt) * 0.95) :]), 2),
                round(max(dt), 2),
                round(oldest, 2),
                *memory(),
            ]
            print(rec, flush=True)
            with open(target / "perf.jsonl", "a") as f:
                print(json.dumps(rec), file=f)
            shot("soak" + str(deadline))
            if deadline >= 1800:
                break
            oldest = 0
            deadline += 300
        a.wait_for_timeout(120)
    b.close()
    assert not errors, errors[:5]
