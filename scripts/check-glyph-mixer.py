"""Verify local mixer preferences and silent startup in a fresh tab."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport={"width":320, "height":568}, has_touch=True)
    context.add_init_script("""window.graphs=[];
      window.AudioContext=class extends AudioContext {
        constructor(){super();this.gains=[];graphs.push(this)}
        createGain(){const g=super.createGain();this.gains.push(g);return g}
      }""")
    url = urljoin(sys.argv[1], "games/living-pixels/?mode=lite&seed=16")
    def open_mix():
        page = context.new_page()
        page.goto(url)
        page.locator("#mapOpen:enabled").wait_for()
        page.locator("#mixOpen").tap()
        assert page.evaluate("graphs.length") == 0
        assert page.locator("#mix").evaluate("el => el.scrollWidth <= el.clientWidth")
        return page
    def levels(page):
        return page.locator("#mix input").evaluate_all("els=>els.map(el=>Number(el.value))")
    p = open_mix()
    assert levels(p) == [55,23,48]
    for name, value in [("music",0), ("water",17), ("fx",0)]:
        p.locator("#"+name+"Level").fill(str(value))
    p.close()
    p = open_mix()
    assert levels(p) == [0,17,0]
    p.locator("#sound").tap()
    p.wait_for_function("graphs[0]?.state==='running'")
    assert p.evaluate("graphs[0].gains[0].gain.value") == 0
    p.locator("#fxLevel").fill("35")
    p.wait_for_function("Math.abs(graphs[0].gains[0].gain.value-.35)<.001")
    p.locator("#mixClose").tap()
    p.locator("#music").tap()
    p.wait_for_function("graphs[1]?.state==='running'")
    assert p.evaluate("graphs[1].gains[0].gain.value") == 0
    p.evaluate("localStorage.setItem('glyph-harbor.mix.v1.waterLevel','999')")
    p.close()
    p = open_mix()
    assert levels(p) == [0,23,35]
    browser.close()
    print("PASS")
