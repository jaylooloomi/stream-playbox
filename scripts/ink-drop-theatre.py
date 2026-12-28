"""Replay game ticks in the local Pages build. Capture only the visible pilot for each blind item."""

import base64
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

d = Path(sys.argv[1])
d.mkdir(parents=True, exist_ok=True)
lib = runpy.run_path("scripts/ink-drop-impact-run.py")
table = json.loads(Path(sys.argv[2]).read_text("utf8"))
items = []
for side in [0, 1]:
    for state in ["lead", "rise", "block", "flip", "loss", "win"]:
        for row in table[:10]:
            if state in ("loss", "win"):
                if (row["result"] == side) != (state == "win"):
                    continue
                at = row["end"]
            else:

                def eligible(p, side=side, state=state):
                    h = p["hits"][side] or {}
                    diff = p["diff"] * (1 - 2 * side)
                    return {
                        "lead": diff >= 100
                        and not p["flip"]
                        and not h.get("lines")
                        and not h.get("rise"),
                        "rise": h.get("rise"),
                        "block": h.get("blocked"),
                        "flip": p["flip"] and diff > 0,
                    }[state]

                ev = next((e for e in row["events"] if eligible(e)), None)
                if not ev:
                    continue
                at = ev["time"]
            items.append([row["seed"], round(at * 1000), side, state])
            break
items = [items[i] for i in [7, 3, 4, 8, 0, 10, 11, 1, 6, 5, 9, 2]]
(d / "key.json").write_text(json.dumps(items))
with sync_playwright() as pw:
    b = lib["launch"](pw)
    a = b.new_page(viewport={"width": 1280, "height": 720})
    lib["bind"](
        a,
        """let t=0,q=[];
performance.now=()=>t;window.deck=()=>Number(location.hash.slice(1));
window.requestAnimationFrame=f=>q.push(f);
window.until=m=>{while(t<m){t=Math.min(t+200,m);q.splice(0).forEach(f=>f(t))}};""",
    )
    pictures = []
    for idx, (seed, ms, side, state) in enumerate(items):
        a.goto(lib["q"]["BASE"] + f"games/ink-drop/?clean=1&sample={idx}#{seed}")
        a.wait_for_function("!!document.querySelector('.stats svg')", polling=50)
        a.add_style_tag(
            content="""body *{visibility:hidden!important}.stats svg.chosen,.stats svg.chosen *{visibility:visible!important}
.stats svg.chosen{position:fixed!important;top:300px!important;left:562px!important;width:156px!important;height:120px!important;overflow:visible}"""
        )
        a.locator(".stats svg").nth(side).evaluate("e=>e.classList.add('chosen')")
        for dt in [0, 160, 320]:
            pose = a.evaluate(
                """([m,dt])=>{until(m);const p=document.querySelector('.chosen');p.getAnimations({subtree:true}).forEach(x=>{x.pause();x.currentTime=dt});return p.dataset.pose}""",
                [ms + dt, dt],
            )
            pic = a.screenshot(clip={"x": 528, "y": 269, "width": 224, "height": 182})
            pictures.append(base64.b64encode(pic).decode())
        print(idx + 1, seed, side, state, pose, flush=True)
    a.set_content(
        '<body style="background:#0a0c20;color:white;margin:0;display:grid;grid-template-columns:1fr 1fr">'
        + "".join(
            '<section style="display:flex;align-items:center;height:118px;border:1px solid #364058"><b style="width:32px;text-align:center">'
            + str(i + 1)
            + "</b>"
            + "".join(
                '<img width="156" src="data:image/png;base64,' + s + '">'
                for s in pictures[i * 3 : i * 3 + 3]
            )
            + "</section>"
            for i in range(12)
        )
    )
    a.set_viewport_size({"width": 1010, "height": 720})
    a.screenshot(path=str(d / "quiz.png"))
    for row in table[10:]:
        seed = row["seed"]
        a.set_viewport_size({"width": 1280, "height": 720})
        a.goto(lib["q"]["BASE"] + f"games/ink-drop/?clean=1&sample={seed}#{seed}")
        a.wait_for_function("!!document.querySelector('.stats svg')", polling=50)
        start, end = row["start"], row["end"]
        for k, sec in enumerate([start + 0.4, (start + end) / 2, end]):
            a.evaluate("n=>until(n)", round(sec * 1000))
            lib["snap"](a, str(seed) + "-" + str(k))
        result = a.locator("#result").inner_text()
        print(seed, result, flush=True)
        assert all(str(s[0]) in result for s in row["stats"])
    b.close()
