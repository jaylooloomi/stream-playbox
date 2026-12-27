"""Test clean tour handoff and deliberate interface-free keyboard exploration."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite&clean=1"))
    p.wait_for_function("document.querySelector('#auto').textContent.length>0")
    footer = p.locator("footer")
    assert footer.is_hidden()
    for button in ("right", "middle"):
        p.mouse.click(185,370,button=button)
        assert footer.is_hidden()
    touch = p.context.new_cdp_session(p)
    first = {"id":1,"x":185,"y":370}
    for action, points in [
        ("touchStart", [first]),
        ("touchStart", [first, {"id":2,"x":240,"y":350}]),
        ("touchMove", [first, {"id":2,"x":280,"y":330}]),
        ("touchEnd", []),
    ]:
        touch.send("Input.dispatchTouchEvent", {"type":action,"touchPoints":points})
    footer.wait_for(state="visible")
    assert p.locator("#auto").inner_text()=="自由探索"
    p.mouse.click(185,370,button="middle")
    assert p.locator("#auto").inner_text()=="自由探索"
    p.keyboard.press("h")
    p.keyboard.press("w")
    assert footer.is_visible(), "Keyboard took control with the interface still hidden"
    assert p.locator("#auto").inner_text()=="自動巡遊"
    p.locator("#quest").tap()
    assert p.locator("#chart").is_visible()
    p.keyboard.press("h")
    assert footer.is_hidden()
    assert p.locator("#chart").evaluate("e=>e.hidden")
    p.keyboard.press("ArrowRight")
    assert footer.is_hidden()
    p.keyboard.press("Escape")
    assert footer.is_visible()
    p.locator("#mixOpen").tap()
    p.locator("#musicLevel").focus()
    p.keyboard.press("ArrowLeft")
    assert p.locator("#musicLevel").input_value()=="54"
    p.keyboard.press("h")
    assert p.locator("#mix").evaluate("e=>e.hidden")
    p.keyboard.press("h")
    assert footer.is_visible()
    p.locator("#options").tap()
    p.locator("#watch").tap()
    assert footer.is_hidden()
    p.keyboard.press("ArrowUp")
    assert footer.is_visible()
    assert p.locator("#auto").inner_text()=="自動巡遊"
    p.locator("#auto").tap()
    p.keyboard.press("h")
    p.touchscreen.tap(185,370)
    assert footer.is_visible()
    assert p.locator("#auto").inner_text()=="自由探索"
    p.touchscreen.tap(185,370)
    assert p.locator("#auto").inner_text()=="自動巡遊"
    print("PASS")
    browser.close()
