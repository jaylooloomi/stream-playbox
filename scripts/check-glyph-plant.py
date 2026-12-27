"""Exercise planting, replacing and removing a tree on a narrow touch viewport."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    page.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.link=s}})")
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    page.locator("#auto").tap()
    page.locator("#options").tap()
    page.locator("#next").tap()
    build = page.locator("#build")
    def wait(label):
        page.wait_for_function("s=>document.querySelector('#build').textContent===s",arg=label,timeout=5000)
    def link():
        page.locator("#options").tap()
        page.locator("#share").tap()
        url = page.evaluate("window.link")
        page.locator("#closeGuide").tap()
        return url
    build.tap()
    wait("移除樹")
    original = link()
    assert "grove=-400.-400.0" in original, original
    for kind, show in [(1,"白鷺歸巢"),(2,"天燈祭")]:
        page.locator("#seed").select_option(str(kind))
        wait("改種")
        assert "改種看"+show in page.locator("#hint").inner_text()
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        build.tap()
        wait("移除樹")
        assert "今夜 "+show in page.locator("#hint").inner_text()
        assert link()==original.replace("-400.0","-400."+str(kind))
    build.tap()
    wait("種樹")
    assert "grove=" not in link()
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite&grove=-3000.500.0"))
    page.locator("#seed").select_option("2")
    page.wait_for_function("document.querySelector('#hint').innerText.includes('今夜 流螢之舞 ｜ 種樹看天燈祭')",timeout=5000)
    assert page.locator("#auto").inner_text() == "自由探索"
    assert "grove=-3000.500.0" in link()
    print("PASS: preview, replace twice at original spot, remove")
    browser.close()
