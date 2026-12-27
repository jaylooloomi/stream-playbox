"""Follow the visible guide from the map across the river in portrait mode."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    page.locator("#auto").tap()
    page.locator("#mapOpen").tap()
    page.locator(".site").get_by_text("竹月園").tap()
    for cue in ["橋頭", "過橋", "竹月園"]:
        page.wait_for_function("cue => document.querySelector('#hint').innerText.includes(cue)", arg=cue, timeout=45000)
        print(page.locator("#hint").inner_text(), flush=True)
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not errors, errors
    browser.close()
