"""Run against an isolated probe build. No browser, trace or clock flags in production."""

import json
import runpy
import statistics
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

q = runpy.run_path("scripts/ink-drop-stream.py")
root, out = Path(sys.argv[1]), Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)


def route(req):
    url = req.request.url.split("?")[0]
    if url.startswith(q["BASE"]):
        f = (root / url[len(q["BASE"]) :]).resolve()
        if f.is_dir():
            f = f / "index.html"
        if root.resolve() in f.parents and f.is_file():
            return req.fulfill(path=str(f))
    q["local_asset"](req)


def latency(b, mobile):
    label = "touch" if mobile else "keys"
    a = b.new_page(
        has_touch=mobile,
        is_mobile=mobile,
        viewport={"width": 390, "height": 844}
        if mobile
        else {"width": 1280, "height": 720},
    )
    a.context.route("**/*", route)
    a.goto(q["BASE"] + "games/ink-drop/", wait_until="networkidle")
    a.keyboard.press("m")
    a.locator("footer button").nth(1).click()
    a.wait_for_timeout(750)
    points = a.locator("nav button").evaluate_all(
        """buttons=>Object.fromEntries(buttons.map(b=>{let r=b.getBoundingClientRect();return [b.dataset.action,{x:r.x+r.width/2,y:r.y+r.height/2}]}))"""
    )
    cd = a.context.new_cdp_session(a)

    def press(action, hold=False):
        if mobile:
            cd.send(
                "Input.dispatchTouchEvent",
                {"type": "touchStart", "touchPoints": [points[action]]},
            )
        else:
            k = {"left": "a", "right": "d", "spin": "w", "down": "s", "drop": "Space"}[
                action
            ]
            a.keyboard.down(k)
        if hold:
            a.wait_for_function("feel.log.length>=2", timeout=3000)
        if mobile:
            cd.send("Input.dispatchTouchEvent", {"type": "touchEnd", "touchPoints": []})
        else:
            a.keyboard.up(k)

    def arm(action):
        a.evaluate("k=>feel.arm(k)", action)

    def records():
        return a.evaluate("""async()=>{for(let i=0;i<10;i++){
    const last=feel.log.at(-1);if(last?.next)break;
    await new Promise(r=>requestAnimationFrame(r))
  }return feel.log}""")

    rows = []
    a.on("pageerror", lambda exc: print(exc, flush=True))
    for i in range(100):
        for name in ["left", "right", "hold", "spin", "down", "drop"]:
            arm(name)
            press("left" if name == "hold" else name, name == "hold")
            record = records()
            assert [r["action"] for r in record] == (
                [name, "repeat"] if name == "hold" else [name]
            ), (name, i, record)
            rows.extend(record)
        if i % 25 == 24:
            print(label, i + 1, flush=True)
    (out / (label + ".json")).write_text(json.dumps(rows))
    for name in ["left", "right", "hold", "repeat", "spin", "down", "drop"]:
        samples = [r for r in rows if r["action"] == name]

        def dist(k,samples=samples):
            values = sorted(r[k] for r in samples)
            return [
                round(x, 2)
                for x in (
                    statistics.median(values),
                    values[94],
                    statistics.mean(values[95:]),
                    values[-1],
                )
            ]

        print(label, name, dist("draw"), dist("next"), flush=True)
    result = {}
    for which in ["wall", "late"]:
        passes = 0
        for i in range(30):
            arm("spin" if which == "wall" else "left")
            a.evaluate("([w,r])=>feel.edge(w,r)", [which, bool(i % 2)])
            press("spin" if which == "wall" else "right" if i % 2 else "left")
            a.wait_for_timeout(60)
            passes += a.evaluate("([w,r])=>feel.edgeOK(w,r)", [which, bool(i % 2)])
        result[which] = passes
    arm("left")
    a.evaluate("feel.rapid()")
    for i in range(100):
        press("right" if i % 2 else "left")
    steps = a.evaluate("steps")
    result["rapid"] = steps == [-1, 1] * 50
    result["moves"] = len(steps)
    # Same event loop turn. A lock must not swallow the next piece's input.
    result["burst"] = a.evaluate(
        """async mobile=>{
  let good=0;for(let i=0;i<100;i++){
   await feel.arm('drop');
   for(const [action,code] of [['drop','Space'],['right','KeyD']]){
    if(mobile){const el=document.querySelector('nav [data-action='+action+']');
     el.click()}
    else for(const type of ['keydown','keyup'])document.body.dispatchEvent(new KeyboardEvent(type,{code,bubbles:true}));
   }
   await new Promise(r=>setTimeout(r,55));
   if(feel.state()[0]===2&&feel.state()[1]===4)good++;
  }return good}""",
        mobile,
    )
    print(label, result, flush=True)
    (out / (label + "-edges.json")).write_text(json.dumps(result))
    a.close()


def shots(b, reduce):
    a = b.new_page(
        viewport={"width": 1280, "height": 720},
        reduced_motion="reduce" if reduce else "no-preference",
    )
    a.context.route("**/*", route)
    a.add_init_script("""let now=0,q=[];performance.now=()=>now;window.requestAnimationFrame=f=>q.push(f);
 window.step=dt=>{now+=dt;q.splice(0).forEach(f=>f(now))}""")
    a.goto(q["BASE"] + "games/ink-drop/", wait_until="networkidle")
    for kind in ["light", "hard", "single", "triple", "cancel", "rise"]:
        a.evaluate("k=>{feel.setupShot(k);step(0)}", kind)
        last = 0
        for t in [0, 20, 60, 110, 190, 310]:
            if t == 20:
                a.evaluate("k=>feel.hit(k)", kind)
            if t:
                a.evaluate("dt=>step(dt)", t - last)
            last = t
            if t == 20:
                e = a.evaluate("feel.impact")
                print(
                    kind,
                    [e[k] for k in ["travel", "lines", "blocked", "rise"]],
                    flush=True,
                )
            a.screenshot(
                path=str(out / (("still-" if reduce else "") + kind + str(t) + ".jpg")),
                quality=93,
                clip={"x": 185, "y": 97, "width": 418, "height": 620},
            )
    a.close()


with sync_playwright() as p:
    b = p.chromium.launch(
        channel="chrome",
        headless=False,
        args=["--window-size=1320,930", "--disable-backgrounding-occluded-windows"],
    )
    for mobile in [False, True]:
        if "--shots" not in sys.argv:
            latency(b, mobile)
        if "--latency" not in sys.argv:
            shots(b, mobile)
    b.close()
