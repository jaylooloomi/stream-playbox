"""Run this Playwright check with a Vite root URL. Optional --shots captures the trial."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    width,height=(390,844) if "--phone" in sys.argv else (900,540)
    p=b.new_page(viewport={"width":width,"height":height},has_touch="--phone" in sys.argv,reduced_motion="reduce" if "--reduce" in sys.argv else "no-preference")
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    star=p.locator("#shootingStar")
    star.wait_for(state="visible",timeout=25000)
    assert star.locator("small").inner_text() == ("點我接住" if "--phone" in sys.argv else "接住我 · F")
    def remaining():
        return float(star.evaluate("el => el.style.getPropertyValue('--remaining')"))
    assert 0 < remaining() <= 1
    if "--panel" in sys.argv:
        p.locator("#auto").tap()
        p.locator("#mixOpen").tap()
        star.wait_for(state="hidden")
        before = remaining()
        p.wait_for_timeout(8500)
        assert remaining() == before
        p.locator("#mixClose").tap()
        star.wait_for(state="visible",timeout=3000)
        p.locator("#auto").tap()
    p.wait_for_timeout(550)
    if "--shots" in sys.argv:p.screenshot(path='catch.jpg')
    if "--skip" in sys.argv:
        star.wait_for(state="hidden",timeout=30000)
        assert remaining() <= 1/6
        assert "接住了" not in p.locator("#hint").inner_text()
    else:
        if "--key" in sys.argv:p.keyboard.press("f")
        elif "--phone" in sys.argv:
            rect=star.bounding_box()
            session=p.context.new_cdp_session(p)
            session.send("Input.dispatchTouchEvent", {"type":"touchStart","touchPoints":[
                {"x":rect["x"]+rect["width"]/2,"y":rect["y"]+24}]})
            p.wait_for_function("document.querySelector('#hint').innerText.includes('接住了')",timeout=2000)
            session.send("Input.dispatchTouchEvent", {"type":"touchEnd","touchPoints":[]})
        else:
            rect=star.bounding_box()
            p.mouse.move(rect["x"]+rect["width"]/2,rect["y"]+24)
            p.mouse.down()
            p.mouse.move(width/2,height/2,steps=4)
            p.mouse.up()
        p.wait_for_function("document.querySelector('#hint').innerText.includes('接住了')",timeout=6500)
        p.wait_for_timeout(925)
        if "--shots" in sys.argv:p.screenshot(path='tail.jpg')
    assert p.locator("#auto").inner_text()=="自由探索"
    print("PASS",p.locator("#score").inner_text(),p.locator("#hint").inner_text())
    assert not errors,errors
    b.close()
