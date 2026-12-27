"""Visit a shared tree across the river, replace it, then check night rollover."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    errors = []
    p.on("pageerror", lambda error: errors.append(str(error)))
    p.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite&grove=-1200.-400.1_0.500.2"))
    p.locator("#auto:not(:empty)").tap()
    p.locator("#mapOpen").tap()
    choice = p.locator("#groveChoice")
    assert choice.input_value() == "1"
    assert "天燈祭" in choice.locator("option:checked").inner_text()
    marker = p.locator("#treeMarker")
    river = p.locator("#channel").bounding_box()
    assert marker.bounding_box()["y"] > river["y"]
    choice.select_option("0")
    assert marker.bounding_box()["y"] < river["y"]
    choice.select_option("1")
    assert p.locator("#guide").evaluate("d => d.scrollWidth <= d.clientWidth")
    p.screenshot(path=os.path.join(os.environ["TEMP"], "treevisit.png"))
    p.locator("#visitTree").tap()
    p.wait_for_function("document.querySelector('#build').textContent === '改種'", timeout=18000)
    p.locator("#build").tap()
    p.locator("#mapOpen").tap()
    assert "流螢之舞" in choice.locator("option:checked").inner_text()
    assert choice.locator("option").count() == 2
    p.locator("#tipsTab").tap()
    p.locator("#next").tap()
    p.locator("#mapOpen").tap()
    assert p.locator("#groveVisit").is_hidden() and marker.is_hidden()
    assert not errors, errors
    browser.close()
    print("PASS")
