"""Earn the missing album entry, play the encore and verify tour isolation."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys, os

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    errors=[]
    p.on("pageerror",lambda e: errors.append(str(e)))
    p.add_init_script("localStorage.setItem('glyph-harbor.events.v1','5')")
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    p.locator("#auto:not(:empty)").tap()
    p.locator("#mapOpen").tap()
    assert p.locator("#encore").count()==0
    p.locator("#tipsTab").tap()
    p.locator("#next").tap()
    p.locator("#seed").select_option("1")
    p.locator("#build").tap()
    p.locator("#auto").tap()
    p.wait_for_function("document.querySelector('#hint').innerText.includes('開地圖看星港共演')", timeout=110000)
    p.wait_for_function("document.querySelector('#score').innerText.includes('第 3 夜')", timeout=110000)
    p.locator("#mapOpen").tap()
    score=p.locator("#score").text_content()
    assert "3/3" in p.locator("#journal").inner_text()
    p.locator("#encore").tap()
    assert p.locator("#replayTitle").inner_text()=="星港共演"
    p.wait_for_timeout(3900)
    p.screenshot(path=os.path.join(os.environ["TEMP"],"encore.png"))
    p.locator("#returnJournal").wait_for(state="hidden",timeout=18000)
    assert p.locator("#encore").evaluate("el=>document.activeElement===el")
    assert p.locator("#score").text_content()==score
    assert not errors, errors
    browser.close()
    print("PASS")
