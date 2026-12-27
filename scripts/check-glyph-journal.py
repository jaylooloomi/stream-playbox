"""Replay collected scenes without consuming the current night's progress."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":320,"height":568},has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("localStorage.setItem('glyph-harbor.events.v1','5')")
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    page.locator("#mapOpen").tap()
    choices = page.locator("#journalChoices button")
    assert choices.count() == 3 and choices.nth(1).is_disabled()
    assert "種鷺松" in choices.nth(1).inner_text()
    score = page.locator("#score").text_content()
    assert page.locator("#guide").evaluate("e => e.scrollWidth <= e.clientWidth")
    if "--shots" in sys.argv: page.screenshot(path="journal.png")
    choices.first.tap()
    assert page.locator("#replayTitle").inner_text() == "流螢之舞"
    assert not page.locator("footer").is_visible()
    page.wait_for_timeout(1200)
    if "--shots" in sys.argv: page.screenshot(path="memory.png")
    page.keyboard.press("Escape")
    assert page.locator("#guide").is_visible()
    assert choices.first.evaluate("e=>document.activeElement===e")
    choices.first.tap()
    page.touchscreen.tap(150,180)
    assert choices.first.is_visible()
    choices.last.focus()
    page.keyboard.press("Space")
    assert page.locator("#replayTitle").inner_text() == "天燈祭"
    page.locator("#returnJournal").wait_for(state="hidden",timeout=18000)
    assert choices.last.is_visible()
    assert page.locator("#score").text_content()==score
    assert page.evaluate("localStorage.getItem('glyph-harbor.events.v1')")=="5"
    page.locator("#closeGuide").tap()
    page.wait_for_function("s=>document.querySelector('#score').textContent!==s",arg=score,timeout=30000)
    assert not errors, errors
    print("PASS: locked hints, replay, focus, return, preserved score and collection")
    browser.close()
