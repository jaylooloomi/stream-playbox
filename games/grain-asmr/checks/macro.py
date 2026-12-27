"""Measure rendered macro shots with a visible Edge window and real browser input."""
import json
import subprocess
from playtest import GAME, URL, sync_playwright

OUT = GAME / "evidence"
AIM = """
window.pickPoint = slip => {
  for(const p of particles){
    const {x,y}=p.body.translation();
    if(p.k!==1 || y<1.2 || y>3.3 || Math.abs(x)>2.8) continue;
    for(let j=0;j<16;j++){
      const a=j*Math.PI/8, d=slip?.195:0;
      const pt={x:x+Math.cos(a)*d,y:y+Math.sin(a)*d};
      if(nearby(pt,.245)?.p!==p) continue;
      return [(1+pt.x/camera.right)*innerWidth/2,(1-pt.y/camera.top)*innerHeight/2,
        (1+2/camera.right)*innerWidth/2,(1+1.7/camera.top)*innerHeight/2];
    }
  }
};
window.state=()=>({mode,held:!!grip,slippery:!!grip?.slippery,count:grip?.items.length,
  chain:run.chain,ready:!drag&&!grip&&!releaseSteps});
"""
OBSERVE = """
window.macro = {kind:shot.kind, age, alpha, x, y, d,
  boardLeft:margin,boardTop:top,side,
  radius:close.right,main:[camera.left,camera.right,camera.top,camera.bottom],
  time:performance.now()};
"""


def inject(route):
    response = route.fetch()
    src = response.text()
    if "lens.js" in route.request.url:
        marker = "renderer.render(overlay, flat);"
        assert src.count(marker) == 1
        src = src.replace(marker, marker + OBSERVE)
    else:
        src += AIM
    route.fulfill(response=response, body=src)


def check(page):
    page.route("**/grain-asmr/main.js*", inject)
    page.route("**/grain-asmr/lens.js*", inject)
    page.goto(URL)
    page.wait_for_function("window.state && !document.querySelector('#play').disabled")
    results = {}

    def capture(kind):
        page.wait_for_function("""k=>window.macro?.kind===k && macro.alpha>=.75 &&
          performance.now()-macro.time<100 && macro.age<.45""", arg=kind, timeout=60000)
        shot = page.evaluate("({...macro,...state()})")
        name = shot["mode"] + "-" + kind
        print(name, shot, flush=True)
        assert shot["kind"] == kind and shot["side"] and shot["x"]+shot["d"] <= shot["boardLeft"]
        assert not results or shot["main"] == next(iter(results.values()))["main"]
        results[name] = shot
        page.screenshot(path=str(OUT / ("macro-"+name+".jpg")), quality=90)

    for kind in ("hold","slip","bowl"):
        capture(kind)
    page.click("#play")
    page.wait_for_timeout(900)
    for slip in (True,False):
        x,y,tx,ty = page.evaluate("pickPoint("+json.dumps(slip)+")")
        if not slip:
            page.keyboard.down("Shift")
        page.mouse.move(x,y)
        page.mouse.down()
        if slip:
            capture("slip")
            page.mouse.up()
            page.wait_for_function("state().ready")
            page.wait_for_timeout(500)
        else:
            page.keyboard.up("Shift")
            capture("hold")
            page.mouse.move(tx,ty,steps=5)
            page.mouse.up()
            capture("bowl")
    assert results["play-hold"]["count"] >= 3
    assert results["play-bowl"]["chain"] >= 3
    assert len(results)==6
    (OUT / "macro.json").write_text(json.dumps(results,indent=2)+"\n")


server = subprocess.Popen(["node","node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","24831","--strictPort"])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge",headless=False,args=["--window-size=1320,850"])
        try:
            assert server.poll() is None
            check(browser.new_page(viewport={"width":1280,"height":720}))
        finally:
            browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
