"""Visible Edge input check. Read game state only to aim and confirm delivery."""
import json
import subprocess
import sys
from playtest import GAME, URL, sync_playwright


def observe(route):
    response = route.fetch()
    source = response.text() + """
window.aimAt = kind => {
  const p=particles.find(p=>p.k===kind && p.body.translation().y>1 && p.body.translation().y<2.5);
  const {x,y}=p.body.translation();
  return [(1+x/camera.right)*innerWidth/2,(1-y/camera.top)*innerHeight/2,
    (1+(kind?2:-2)/camera.right)*innerWidth/2,(1+2/camera.top)*innerHeight/2];
};
window.readRun = () => ({chain:run.chain,bonus:run.bonus,elapsed:30-remaining,held:!!grip,
  hint:el('hint').innerText,score:scoreboard.innerText});
"""
    route.fulfill(response=response, body=source)


def check(page, label):
    page.route("**/grain-asmr/main.js*", observe)
    page.goto(URL)
    page.click("#play")
    page.wait_for_timeout(650)
    rows = [page.evaluate("readRun()")]
    for i in range(1, 4):
        x, y, tx, ty = page.evaluate("aimAt("+str((i-1)%2)+")")
        page.mouse.move(x, y)
        page.mouse.down()
        page.wait_for_function("readRun().held", timeout=3000)
        page.mouse.move(tx, ty, steps=4)
        page.mouse.up()
        page.wait_for_function("readRun().chain==="+str(i), timeout=3000)
        page.wait_for_timeout(130)
        rows.append(page.evaluate("readRun()"))
        if i != 2:
            page.screenshot(path=str(GAME / f"evidence/{label}-{i}.jpg"), quality=90)
    page.wait_for_function("readRun().elapsed>=10")
    rows.append(page.evaluate("readRun()"))
    print(rows)
    (GAME / f"evidence/{label}.json").write_text(json.dumps(rows, ensure_ascii=False, indent=2)+"\n", encoding="utf8")
    assert rows[3]["bonus"] == 1 and rows[3]["elapsed"] < 10
    if label == "hint":
        assert all("每粒 +1" in row["hint"] for row in rows)
        assert all("點單 +3" in row["hint"] for row in rows[1:3])


server = subprocess.Popen(["node","node_modules/vite/bin/vite.js","--host","127.0.0.1","--port","24831","--strictPort"])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=False, args=["--window-size=1320,850"])
        try:
            assert server.poll() is None
            check(browser.new_page(viewport={"width":1280,"height":720}), "hint-before" if "--before" in sys.argv else "hint")
        finally:
            browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
