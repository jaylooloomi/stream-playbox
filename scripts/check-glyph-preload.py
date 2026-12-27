"""Exercise first-time festival loading with an artificial network delay."""
import sys
import time
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 320})
    requests = []
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    def delay(route):
        requests.append(page.locator("#score").text_content())
        response = route.fetch()
        time.sleep(2)
        route.fulfill(response=response)
    page.route("**/glyph-music/4.mp3", delay)
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    page.locator("#music").click()
    page.wait_for_function("document.querySelector('#now').textContent==='港燈慢行'")
    page.wait_for_function("document.querySelector('#score').textContent.includes('6/6')", timeout=90000)
    page.wait_for_function("document.querySelector('#now').textContent==='六燈夜祭'", timeout=1000)
    assert len(requests)==1 and '4/6' in requests[0], requests
    assert not errors, errors
    print("PASS: single delayed request at", requests[0], "festival ready at 6/6")
    browser.close()
