"""Run this Playwright check with a Vite root URL. Optional --shots captures the trial."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    width,height=(390,844) if "--phone" in sys.argv else (900,540)
    p=b.new_page(viewport={"width":width,"height":height},reduced_motion="reduce" if "--reduce" in sys.argv else "no-preference")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    star=p.locator("#shootingStar")
    star.wait_for(state="visible",timeout=25000)
    p.wait_for_timeout(550)
    if "--shots" in sys.argv:p.screenshot(path='catch.jpg')
    if "--skip" in sys.argv:
        star.wait_for(state="hidden",timeout=30000)
        assert "接住了" not in p.locator("#hint").inner_text()
    else:
        if "--key" in sys.argv:p.keyboard.press("f")
        else:
            rect=star.bounding_box()
            p.mouse.click(rect["x"]+rect["width"]/2,rect["y"]+24)
        p.wait_for_function("document.querySelector('#hint').innerText.includes('接住了')",timeout=6500)
        p.wait_for_timeout(925)
        if "--shots" in sys.argv:p.screenshot(path='tail.jpg')
    assert p.locator("#auto").inner_text()=="自由探索"
    print("PASS",p.locator("#score").inner_text(),p.locator("#hint").inner_text())
    assert not errors,errors
    b.close()
