"""Complete a resident wish using only keyboard input."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
with sync_playwright() as pw:
    b = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = b.new_page(viewport={"width":800,"height":450})
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    p.locator("#mapOpen:enabled").wait_for()
    key=p.keyboard.press
    def focus(name):
        for _ in range(24):
            if p.evaluate("document.activeElement.id")==name:
                return
            key("Tab")
        raise AssertionError(name)
    def activate(name):
        focus(name)
        key("Enter")
    activate("auto")
    activate("options")
    activate("next")
    activate("studio")
    assert p.evaluate("document.activeElement.id")=="slot"
    key("ArrowRight")
    assert p.locator("#district").inner_text()=="東橋街"
    key("ArrowDown")
    assert "南岸 1" in p.locator("#position").inner_text()
    key("ArrowUp")
    key("ArrowLeft")
    key("ArrowLeft")
    items=p.locator("#wish").inner_text().split(" · ")[1].split(" 相鄰")[0].split(" ＋ ")
    for i,label in enumerate(items):
        if i: key("ArrowRight")
        focus("item")
        key("Home")
        for _ in range(p.locator("#item option").all_text_contents().index(label)):
            key("ArrowDown")
        assert f"北岸 {i+2}" in p.locator("#position").inner_text()
        activate("place")
    assert p.locator("#visit").is_enabled()
    key("Control+z")
    assert p.locator("#visit").is_disabled()
    activate("place")
    activate("visit")
    assert p.evaluate("document.activeElement.id")=="studio"
    p.wait_for_function("document.querySelector('#neighbor').innerText.includes('新朋友')",timeout=16000)
    key("Enter")
    p.mouse.click(400,225)
    key("ArrowDown")
    assert "南岸" in p.locator("#position").inner_text()
    key("Escape")
    assert p.evaluate("document.activeElement.id")=="studio"
    print("PASS",items)
    b.close()
