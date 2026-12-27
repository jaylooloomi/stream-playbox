from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 450}, has_touch=True)
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    page.locator("#auto:not(:empty)").tap()
    page.locator("#options").tap()
    page.locator("#next").tap()
    marker = page.locator("#walkTarget")
    page.set_default_timeout(6000)
    # From (-4,-4), this point on the river should first lead to the middle bridge.
    page.touchscreen.tap(445, 290)
    marker.wait_for(state="visible")
    bounds = marker.bounding_box()
    print(bounds, page.locator("#hint").inner_text())
    assert 396 < bounds["x"] + bounds["width"]/2 < 500
    assert bounds["y"] + bounds["height"]/2 < 280
    assert "落點" in page.locator("#hint").inner_text()
    page.keyboard.press("ArrowLeft")
    marker.wait_for(state="hidden")
    page.touchscreen.tap(290, 200)
    marker.wait_for(state="visible")
    marker.wait_for(state="hidden")
    assert "落點" not in page.locator("#hint").inner_text()
    page.touchscreen.tap(550, 230)
    marker.wait_for(state="visible")
    page.locator("#auto").tap()
    marker.wait_for(state="hidden")
    assert page.evaluate("""async () => {
        const marker = document.querySelector('#walkTarget');
        let writes = 0;
        const observer = new MutationObserver(records => writes += records.length);
        observer.observe(marker, {attributes:true, attributeFilter:['hidden']});
        for (let i=0; i<10; i++) await new Promise(requestAnimationFrame);
        observer.disconnect();
        return writes;
    }""") == 0
    browser.close()
    print("PASS")
