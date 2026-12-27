"""Play to the last lamp, check the live shot and next-night camera preference."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    errors = []
    page.on("pageerror",lambda e: errors.append(str(e)))
    def instrument(route):
        response = route.fetch()
        token = "function renderHarbor(view = cam) {"
        source = response.text().replace(token, token + """
          window.shot={night,span:2*view.right/view.zoom,cell:uniforms.cell.value.x,
            performing:!!win,age:clock-win};
        """)
        route.fulfill(response=response,body=source)
    page.route("**/living-pixels/main.js*",instrument)
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite&grove=-400.-400.2"))
    zoom = page.locator("#zoom")
    page.locator("#auto:not(:empty)").wait_for()
    zoom.tap()
    page.wait_for_function("window.shot?.span<3")
    for night in (1,2):
        page.wait_for_function("n=>shot.night===n && shot.performing && shot.age>1",arg=night,timeout=120000)
        assert page.evaluate("shot.span>18 && shot.cell===4"),page.evaluate("shot")
        if night==2:
            zoom.tap()
            zoom.tap()
        page.wait_for_function("n=>shot.night>n",arg=night,timeout=30000)
        if night==1:
            page.wait_for_function("shot.span<3 && shot.cell===8")
            assert zoom.inner_text()=="回到遠景"
        else:
            assert zoom.inner_text()=="放大字元"
            assert page.evaluate("shot.cell===4")
        print("PASS",night,flush=True)
    assert not errors, errors
    browser.close()
