"""Headed production build. Only accepts tester-specified taps/keys.
Freeze between screenshots to exclude network/model latency. No placement bot.
Usage: python scripts/ink-drop-table.py FOLDER old|new desk|blind
"""

import json
import runpy
import sys
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

d = Path(sys.argv[1])
d.mkdir(parents=True, exist_ok=True)
v = sys.argv[2]
blind = sys.argv[3] == "blind"
tools = runpy.run_path("scripts/ink-drop-impact-run.py")
clock = """let t=0,q=[];
performance.now=()=>t;
window.requestAnimationFrame=f=>q.push(f);
window.step=n=>{while(n>0&&!document.querySelector('#result').textContent){let dt=Math.min(100,n);t+=dt;n-=dt;q.splice(0).forEach(f=>f(t))}};
window.deck=()=>window.card;
window.stats=()=>[document.querySelector('#result').innerText,
 ...Array.from(document.querySelectorAll('.record b'),b=>Number(b.textContent)),
 document.querySelector('#time').textContent,t]"""
seeds = [90081, 90159, 90009] if v == "old" else [90176, 90337, 90187]


def round_trip(a, mobile, key, i, seed):
    def press(node):
        if mobile:
            node.tap()
        else:
            node.click()

    a.evaluate("s=>window.card=s", seed)
    if i == 0 and mobile:
        press(a.locator("#learn"))
    else:
        press(a.locator("footer button").nth(1))
        if i == 0:
            press(a.locator("#options button").nth(0))
        if i == 5:
            press(a.locator("#options button").nth(1))
    a.evaluate("step(100)")
    points = a.locator("nav button").evaluate_all(
        "bs=>bs.map(b=>{const r=b.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]})"
    )
    record = []
    start = None

    def snapshot():
        stats = a.evaluate("stats()")
        record.append([cmd, stats])
        (d / (key + ".json")).write_text(
            json.dumps(
                {
                    "seed": seed,
                    "ms": stats[-1] - start if start else 0,
                    "record": record,
                },
                ensure_ascii=False,
            ),
            "utf8",
        )
        a.screenshot(path=str(d / (key + ".jpg")), quality=85)
        if len(record) == 1:
            tools["snap"](a, key + "-open")
        if stats[1] and not (d / (key + "-clear.jpg")).exists():
            tools["snap"](a, key + "-clear")
        (d / (key + ".ok")).touch()
        return bool(stats[0])

    cmd = ""
    done = snapshot()
    print(key, flush=True)
    while True:
        path = d / (key + ".in")
        if not path.exists():
            time.sleep(0.08)
            continue
        cmd = path.read_text("utf-8-sig").strip()
        path.unlink()
        if cmd == "next" and done:
            break
        if not done:
            if not start:
                start = a.evaluate("performance.now()")
            items = cmd.split() if blind else list(cmd)
            for token in items:
                if token in ("wait", "!"):
                    a.evaluate("step(61000)")
                    break
                if blind:
                    x, y = map(float, token.split(","))
                    a.touchscreen.tap(x, y)
                elif token in "lurad":
                    n = "lurad".index(token)
                    if mobile:
                        a.touchscreen.tap(*points[n])
                    else:
                        a.keyboard.press(["a", "w", "d", "s", "Space"][n])
                elif token == "g":
                    if mobile:
                        press(a.locator("#lesson button:visible"))
                    else:
                        a.keyboard.press("f")
                a.evaluate("step(260)")
                if a.evaluate("stats()[0]"):
                    break
            a.evaluate("step(1040)")
        done = snapshot()


with sync_playwright() as pw:
    b = tools["launch"](pw)
    for user in ["a", "b", "c"] if blind else ["k", "t"]:
        mobile = user != "k"
        a = b.new_page(
            viewport={"width": 390, "height": 844}
            if mobile
            else {"width": 1280, "height": 720},
            has_touch=mobile,
            is_mobile=mobile,
        )
        tools["bind"](a, clock + ";window.card=37")
        a.goto(tools["q"]["BASE"] + "games/ink-drop/", wait_until="networkidle")
        if not blind:
            a.keyboard.press("m")

        for i, seed in enumerate(seeds if blind else list(range(37, 42)) * 2):
            round_trip(a, mobile, v + user + str(i + 1), i, seed)
        a.close()
    b.close()
