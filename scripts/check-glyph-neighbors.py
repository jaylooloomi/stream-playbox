"""Play the harbor wish loop with a local Vite server and Playwright."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p=b.new_page(viewport={"width":390,"height":844})
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    p.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    p.set_default_timeout(9000)
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    def click(name):
        p.locator("#"+name).click()
    click("auto")
    click("options")
    click("next")
    click("studio")
    p.mouse.click(112,255)
    assert "北岸 1" in p.locator("#position").inner_text()
    wish=p.locator("#wish").inner_text()
    print(wish,flush=True)
    items=wish.split(" · ")[1].replace(" 相鄰","").split(" ＋ ")
    assert p.locator("#visit").is_disabled()
    for i,label in enumerate(items):
        if i: click("slot")
        p.locator("#item").select_option(label=label)
        click("place")
    assert p.locator("#visit").is_enabled()
    click("undo")
    assert p.locator("#visit").is_disabled()
    click("place")
    p.wait_for_timeout(400)
    if "--screenshots" in sys.argv:
        p.screenshot(path="wish.jpg")
    click("visit")
    p.wait_for_function("document.querySelector('#neighbor').innerText.includes('新朋友')",timeout=15000)
    click("zoom")
    p.wait_for_timeout(640)
    if "--screenshots" in sys.argv:
        p.screenshot(path="friend.jpg")
    click("zoom")
    p.wait_for_timeout(800)
    if "--screenshots" in sys.argv:
        p.screenshot(path="riverlight.jpg")
    p.reload()
    click("studio")
    assert p.locator("#friendCount").inner_text()=="好友 1/8"
    assert not errors,errors
    print("PASS")
    b.close()
