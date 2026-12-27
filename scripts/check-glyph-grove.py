"""Visit a shared tree across the river, replace it, then check night rollover."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin, urlsplit, parse_qs
import sys
import os

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    errors = []
    p.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.link=s}})")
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
    def copy_grove(expected):
        p.locator("#tipsTab").tap()
        p.evaluate("window.link = null")
        p.locator("#share").tap()
        link = p.wait_for_function("window.link").json_value()
        assert parse_qs(urlsplit(link).query) == {"seed": ["16"], "grove": [expected]}
        p.locator("#mapTab").tap()
        return link

    remix = copy_grove("-1200.-400.1_0.500.0")
    p.locator("#closeGuide").tap()
    p.locator("#build").tap()
    p.locator("#mapOpen").tap()
    assert choice.locator("option").count() == 1
    p.locator("#undoPlant").tap()
    assert "流螢之舞" in choice.locator("option:checked").inner_text()
    p.locator("#undoPlant").tap()
    assert p.locator("#undoPlant").is_hidden()
    assert "天燈祭" in choice.locator("option:checked").inner_text()
    copy_grove("-1200.-400.1_0.500.2")
    p.locator("#closeGuide").tap()
    p.locator("#auto").tap()
    p.wait_for_function("document.querySelector('#hint').textContent.includes('天燈祭 ✦ 親手種樹可收藏')", timeout=120000)
    assert "0/3" in p.locator("#journal").text_content()
    p.wait_for_function("document.querySelector('#score').textContent.includes('第 2 夜')", timeout=45000)
    p.locator("#mapOpen").tap()
    assert p.locator("#groveVisit").is_hidden() and marker.is_hidden()
    assert not errors, errors
    p.close()
    guest = browser.new_page(viewport={"width": 390, "height": 844})
    guest.goto(remix)
    guest.locator("#mapOpen").click()
    assert "流螢之舞" in guest.locator("#groveChoice option:checked").inner_text()
    assert guest.locator("#undoPlant").is_hidden()
    assert "0/3" in guest.locator("#journal").inner_text()
    guest.locator("#closeGuide").click()
    guest.wait_for_function("document.querySelector('#hint').textContent.includes('流螢之舞 ✦ 親手種樹可收藏')", timeout=120000)
    assert "0/3" in guest.locator("#journal").text_content()
    browser.close()
    print("PASS")
