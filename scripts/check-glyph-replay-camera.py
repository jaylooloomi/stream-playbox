"""Check that album framing survives device rotation without changing exploration."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width":390,"height":844}, reduced_motion="reduce",has_touch=True)
    p.add_init_script("localStorage.setItem('glyph-harbor.events.v1','7')")
    def inspect(route):
        response = route.fetch()
        token = "function renderHarbor(view = cam) {"
        assert token in response.text()
        route.fulfill(response=response,body=response.text().replace(token,token+"""
          window.frame = {
            width: innerWidth, span: 2*view.right/view.zoom,
            cell: uniforms.cell.value.x, replay: view !== cam,
            clock, zoom: cam.zoom, pos: pos.toArray()
          };
        """))
    p.route("**/living-pixels/main.js*",inspect)
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    p.locator("#auto:not(:empty)").tap()
    p.locator("#zoom").tap()
    p.wait_for_function("window.frame?.span<3")
    p.locator("#mapOpen").tap()
    original=p.evaluate("frame")
    for selector in ["#encore","#journalChoices button:first-child"]:
        p.locator(selector).tap()
        for w,h in [(390,844),(667,375),(390,844)]:
            p.set_viewport_size({"width":w,"height":h})
            p.wait_for_function("w=>frame.replay && frame.width===w",arg=w,timeout=3000)
            state=p.evaluate("frame")
            assert state["span"]>=18.99 and state["cell"]==4
            for field in ["clock","zoom","pos"]:
                assert state[field]==original[field]
        p.locator("#returnJournal").tap()
    p.locator("#closeGuide").tap()
    p.wait_for_function("!frame.replay && frame.span<3 && frame.cell===8")
    assert p.evaluate("frame.pos")==original["pos"]
    browser.close()
    print("PASS")
