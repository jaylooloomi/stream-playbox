"""Check manual pickup, assisted return and spectator mode in Chromium."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    page.locator("#quest").tap()
    page.locator("#chart button").get_by_text("朱鳥居").tap()
    page.wait_for_function("document.querySelector('#quest').textContent.includes('帶貓回家')", timeout=60000)
    assert "風車埠" in page.locator("#clue").text_content()
    page.locator("#auto").tap()
    page.wait_for_function("document.querySelector('#hint').textContent.includes('風車埠')", timeout=5000)
    page.wait_for_function("document.querySelector('#quest').textContent.includes('已送達 1/4')", timeout=45000)
    assert "小橘已回到風車埠" in page.locator("#hint").inner_text()
    score = page.locator("#score").inner_text()
    page.wait_for_function("old => document.querySelector('#score').innerText !== old", arg=score, timeout=60000)
    assert page.locator("#auto").inner_text() == "自由探索"
    page.reload()
    page.wait_for_function("document.querySelector('#quest').textContent.includes('尋貓 1/4')")
    assert not errors, errors
    browser.close()
    print("PASS: assisted return, arrival notice, tour resumes, saved home")
