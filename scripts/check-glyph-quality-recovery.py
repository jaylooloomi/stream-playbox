"""Feed synthetic frame budgets into the dev build and check actual buffer sizes."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":1920, "height":1080})
    def inject(route):
        response=route.fetch()
        src=response.text()
        assert "  adaptQuality(dt);" in src
        route.fulfill(response=response,body=src.replace("  adaptQuality(dt);","  window.sampleFrame = adaptQuality;"))
    page.route("**/games/living-pixels/main.js*",inject)
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16"))
    page.wait_for_function("!!window.sampleFrame")
    def feed(seconds,fps):
        page.evaluate("([s,f])=>{for(let i=0;i<s*f;i++)window.sampleFrame(1/f)}",[seconds,fps])
    def width():
        return page.locator("canvas").first.evaluate("el=>el.width")
    def advance():
        page.locator("#options").click()
        page.locator("#next").click()
    assert width()==1920
    feed(5,20)
    assert width()==1100
    feed(35,60)
    assert width()==1100
    advance()
    assert width()==1200
    feed(4,40)
    feed(35,60)
    advance()
    assert width()==1100
    feed(30,60)
    advance()
    assert width()==1200
    page.locator("#options").click()
    page.locator("#quality").click()
    feed(8,20)
    assert width()==1100
    page.locator("#quality").click()
    feed(8,20)
    assert width()==1920
    browser.close()
    print("PASS resolution changes, cooldown, manual overrides")
