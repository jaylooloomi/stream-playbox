"""Run from repository root with a fresh output directory. Requires Playwright, Chrome, psutil and the stream test dependencies."""

import json
import runpy
import shutil
import statistics
import sys
import tempfile
import time
from contextlib import contextmanager
from pathlib import Path

import psutil
from playwright.sync_api import sync_playwright

d = Path(sys.argv[1])
live = "--broadcast" in sys.argv
d.mkdir(parents=True, exist_ok=True)
q = runpy.run_path("scripts/ink-drop-stream.py")


@contextmanager
def native_visibility():
    # Playwright 1.58.0 forces even background pages to report visible.
    # Use a disposable driver copy for the real Chrome visibility test.
    if not live:
        yield
        return
    from playwright._impl import _transport

    original = _transport.compute_driver_executable
    node, cli = original()
    with tempfile.TemporaryDirectory() as temp:
        package = shutil.copytree(Path(cli).parent, Path(temp) / "package")
        page = package / "lib/server/chromium/crPage.js"
        source = page.read_text("utf8")
        call = 'promises.push(this._client.send("Emulation.setFocusEmulationEnabled", { enabled: true }));'
        assert source.count(call) == 1, "Check installed Playwright focus emulation"
        page.write_text(source.replace(call, "void 0;"), "utf8")
        _transport.compute_driver_executable = lambda: (node, str(package / "cli.js"))
        try:
            yield
        finally:
            _transport.compute_driver_executable = original


with native_visibility(), sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=False,
        ignore_default_args=[
            "--disable-renderer-backgrounding",
            "--disable-background-timer-throttling",
        ],
        args=[
            "--window-size=1330,830",
            "--disable-features=CalculateNativeWinOcclusion",
        ],
    )
    ctx = b.new_context(viewport={"width": 1280, "height": 720})
    a = ctx.new_page()
    ctx.route("**/*", q["local_asset"])
    if live:
        # Match the five observed duels. The rest of the hour uses native RNG.
        def fixed_opening(route):
            name = route.request.url.split("/")[-1]
            src = (q["ROOT"] / "assets" / name).read_text("utf8")
            init = "Math.floor(Math.random()*4294967296)"
            assert src.count(init) == 1
            route.fulfill(
                content_type="application/javascript",
                body=src.replace(
                    init, f"window.trackPK(window.seedPK<=41?window.seedPK++:{init})"
                ),
            )

        ctx.route(q["BASE"] + "assets/inkDrop-*.js", fixed_opening)
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.add_init_script(
        "let last;window.framesPK=[];function watch(t){if(last)framesPK.push(t-last);last=t;requestAnimationFrame(watch)}requestAnimationFrame(watch)"
    )
    if live:
        a.add_init_script("""
        window.seedPK=37;
        window.trackPK=seed=>{
          monitorPK.push([performance.now(),'seed',seed]);
          return seed;
        };
        const audioStart=AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start=function(...args){
          if(this.loop) window.musicPK=this.context;
          return audioStart.apply(this,args);
        };
        window.monitorPK=[];
        new PerformanceObserver(list=>list.getEntries().forEach(e=>
          monitorPK.push([e.startTime,'longtask',e.duration])
        )).observe({type:'longtask'});
        for(const name of ['visibilitychange','webglcontextlost','webglcontextrestored'])
          document.addEventListener(name,()=>monitorPK.push([performance.now(),name,document.visibilityState]),true);
        let prev, lastState;
        function monitor(t) {
          const round=document.querySelector('#round')?.textContent;
          const res=document.querySelector('#result');
          if(round&&res){
            const phase=round+(document.body.classList.contains('replaying')?' replay':res.textContent?' result':' live');
            const gap=+(t-prev||0).toFixed(2);
            if(phase!==lastState || !phase.endsWith('live') || gap>100)
              monitorPK.push([t,phase,gap]);
            lastState=phase;
          }
          prev=t;
          requestAnimationFrame(monitor);
        }
        requestAnimationFrame(monitor);
        """)
    query = "?clean=1&qr=1" if live else ""
    a.goto(q["BASE"] + "games/ink-drop/" + query, wait_until="networkidle")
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
    if live:
        a.wait_for_function(
            "window.musicPK?.state==='running' && document.querySelector('#qr').clientWidth>0"
        )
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
    recovered = set()
    captured = set()
    if live:
        origin = a.evaluate("performance.now()")
        psutil.cpu_percent()
        samples = []
    while True:
        state = a.evaluate(
            """()=>['#round','#time','#lead','.stats','.message','.warning','#result'].map(s=>[...document.querySelectorAll(s)].map(e=>e.innerText)).concat([document.visibilityState,document.querySelector('#arena canvas').getContext('webgl2').isContextLost()])"""
        )
        elapsed = time.monotonic() - start
        if live:
            if len(samples) % 20 == 0:
                memory_percent = psutil.virtual_memory().percent
            samples.append([round(elapsed, 3), psutil.cpu_percent(), memory_percent])
            if elapsed >= 1050 and "webgl" not in recovered:
                a.evaluate("""()=>{
                  const g=document.querySelector('#arena canvas').getContext('webgl2');
                  const ext=g.getExtension('WEBGL_lose_context');
                  g.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),1500),{once:true});
                  ext.loseContext();
                }""")
                a.wait_for_function("!document.querySelector('#graphics').hidden")
                shot("lost")
                a.wait_for_function("document.querySelector('#graphics').hidden")
                recovered.add("webgl")
                a.wait_for_timeout(1700)
                shot("restored")
                print("context recovered", elapsed, flush=True)
            if elapsed >= 2250 and "tab" not in recovered:
                other = ctx.new_page()
                other.bring_to_front()
                other.wait_for_timeout(4000)
                print(
                    a.evaluate(
                        "[document.visibilityState,musicPK.state,monitorPK.slice(-4)]"
                    ),
                    flush=True,
                )
                assert a.evaluate("document.hidden && musicPK.state==='suspended'")
                other.close()
                a.bring_to_front()
                a.wait_for_function("!document.hidden && musicPK.state==='running'")
                recovered.add("tab")
                a.wait_for_timeout(1700)
                shot("foreground")
                print("foreground recovered", elapsed, flush=True)
        r = int(state[0][0].split()[-1])
        if live and r <= 6:
            phase = a.evaluate(
                "document.body.classList.contains('replaying')?'replay':document.querySelector('#result').textContent?'result':'live'"
            )
            if (r, phase) not in captured:
                captured.add((r, phase))
                a.wait_for_timeout(400)
                shot(f"after{r}-{phase}")
        if state[-2:] != ["visible", False]:
            raise RuntimeError(f"page visibility and context loss: {state[-2:]}")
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
            if (
                not live
                and r <= 10
                and (not last or state[5] != last[5] and any(state[5]))
            ):
                shot(f"new{r}-{int(elapsed)}")
            if r != lastRound:
                print("round", r, round(elapsed), flush=True)
                lastRound = r
            last = state
        if elapsed >= deadline:
            if live:
                probes = a.evaluate("""()=>[monitorPK.splice(0),musicPK.state,document.querySelector('#source').textContent,
                    document.querySelector('#qr').clientWidth]""")
                assert probes[1] == "running" and probes[3] > 0
                with open(target / "timeline.jsonl", "a") as f:
                    print(json.dumps([origin, probes, samples]), file=f)
                samples = []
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
            if deadline >= (3600 if live else 1800):
                break
            oldest = 0
            deadline += 300
        a.wait_for_timeout(120)
    b.close()
    if live:
        assert recovered == {"webgl", "tab"}
    assert not errors, errors[:5]
