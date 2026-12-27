"""Exercise the production frame monitor in an isolated Chrome profile."""

import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

qa = runpy.run_path("scripts/ink-drop-stream.py")
clock = """
let queue=[],t=0;
window.requestAnimationFrame=f=>queue.push(f);
window.advance=dt=>{t+=dt;queue.splice(0).forEach(fn=>fn(t))};
performance.now=()=>t;
Math.random=()=>37/4294967296;
window.logs=async()=>new Promise((resolve,reject)=>{
 const request=indexedDB.open("ink-drop-local");
 request.onupgradeneeded=()=>request.transaction.abort();
 request.onerror=()=>reject(request.error);
 request.onsuccess=()=>{
   const db=request.result;
   const rows=db.transaction('stalls').objectStore('stalls').getAll();
   rows.onsuccess=()=>{db.close();resolve(rows.result)};
   rows.onerror=()=>reject(rows.error);
 }
});
"""
with sync_playwright() as p:
    browser = p.chromium.launch(channel="chrome", headless=False)
    a = browser.new_page(viewport={"width": 1280, "height": 720})
    a.context.route("**/*", qa["local_asset"])
    a.on("pageerror", lambda e: print(str(e), flush=True))
    a.add_init_script(clock)
    a.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
    requests = []
    a.on("request", lambda r: requests.append(r.method))
    a.evaluate("advance(16)")
    a.keyboard.press("p")
    a.evaluate("for(let i=0;i<630;i++)advance(16);advance(1000)")
    a.wait_for_timeout(180)
    assert not a.evaluate(
        "indexedDB.databases().then(dbs=>dbs.some(d=>d.name==='ink-drop-local'))"
    )
    for gap in range(1001, 1009):
        a.evaluate("gap=>{for(let i=0;i<630;i++)advance(16);advance(gap)}", gap)
        a.wait_for_timeout(180)
    # Do not create an empty database by racing the idle writer on first use.
    a.wait_for_timeout(2500)
    assert a.evaluate(
        "indexedDB.databases().then(dbs=>dbs.some(d=>d.name==='ink-drop-local'))"
    )
    log = a.evaluate("logs()")
    assert [e["gapMs"] for e in log] == list(range(1003, 1009))
    assert all(
        e["round"] == 1 and e["seed"] == 37 and e["beforeMs"] == [16] * 625 for e in log
    )
    assert not requests
    # The same origin can recover entries after a fresh navigation.
    a.reload(wait_until="networkidle")
    assert a.evaluate("logs()") == log
    Path(sys.argv[1]).write_text(
        json.dumps(
            [
                {
                    "round": e["round"],
                    "seed": e["seed"],
                    "gap": e["gapMs"],
                    "n": len(e["beforeMs"]),
                    "prior": sum(e["beforeMs"]),
                }
                for e in log
            ],
            indent=2,
        )
    )
    print("Bounded history, threshold, no request and reload verified.")
    a.close()
    # Isolate monitor overhead from synthetic jumps through the game loop.
    page = browser.new_page()
    page.context.route("**/*", qa["local_asset"])
    page.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
    source = Path("games/ink-drop/stalls.js").read_text("utf8")
    result = page.evaluate(
        """async source=>{
      const {frameMonitor}=await import(URL.createObjectURL(new Blob([source],{type:'text/javascript'})));
      const tick=frameMonitor();
      let t=0;
      const sample=async(write)=>{
        const gaps=[],calls=[];
        let previous;
        for(let i=0;i<180;i++){
          const now=await new Promise(requestAnimationFrame);
          if(previous) gaps.push(now-previous);
          previous=now;
          if(i%20===0){
            for(let j=0;j<625;j++)tick(t+=16,2,38);
            const start=performance.now();
            tick(t+=write?1010:16,2,38);
            calls.push(performance.now()-start);
          }
        }
        return {maxCall:Math.max(...calls),p95:gaps.sort((a,b)=>a-b)[170],max:Math.max(...gaps)};
      };
      return {baseline:await sample(false),injected:await sample(true)};
    }""",
        source,
    )
    print(result)
    Path(sys.argv[1]).with_suffix(".timing.json").write_text(
        json.dumps(result, indent=2)
    )
    browser.close()
