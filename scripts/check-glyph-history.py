"""Verify map replay isolation, link privacy and the five-night rolling limit."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    p.set_default_timeout(10000)
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.link=s}})")
    p.goto(urljoin(sys.argv[1], "games/living-pixels/?mode=lite&seed=16&grove=0.500.2&private=hide"))
    history = p.locator("#recentNights")
    assert history.is_hidden()
    def advance():
        p.locator("#options").tap()
        p.locator("#next").tap()
    p.wait_for_function("document.querySelector('#score').textContent.includes('第 2 夜')", timeout=120000)
    p.locator("#auto:not(:empty)").tap()
    p.locator("#mapOpen").tap()
    history.locator("summary").tap()
    link = history.locator("a").first
    assert "第 1 夜" in link.inner_text() and "天燈祭" in link.inner_text()
    url = link.get_attribute("href")
    assert "?seed=16&grove=0.500.2#quay=" in url
    assert "private" not in url and "mode" not in url
    history.locator("button").tap()
    assert p.evaluate("window.link") == url
    assert p.locator("#guide").evaluate("el=>el.scrollWidth <= el.clientWidth")
    with p.expect_popup() as popup:
        link.tap()
    replay = popup.value
    replay.locator("#mapOpen").click()
    assert "天燈祭" in replay.locator("#groveChoice option:checked").inner_text()
    assert replay.locator("#recentNights").is_hidden()
    replay.close()
    assert "第 2 夜" in p.locator("#score").inner_text()
    p.locator("#closeGuide").tap()
    for _ in range(5):
        advance()
    p.locator("#mapOpen").tap()
    assert history.locator("a").count() == 5
    assert "第 6 夜" in link.inner_text()
    assert "第 2 夜" in history.locator("a").last.inner_text()
    browser.close()
    print("PASS")
