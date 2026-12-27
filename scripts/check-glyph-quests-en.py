"""Play a localized rescue and a resident request in the same profile."""
import sys
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 320, "height": 568},has_touch=True)
    page.add_init_script("localStorage.setItem('pawty_portal_locale','en')")
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    url=urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite")
    page.goto(url)
    def tap(id):
        page.locator("#"+id).tap(timeout=9000)
    def wait(id, text):
        page.wait_for_function("([id,s])=>document.getElementById(id).textContent.includes(s)",arg=[id,text],timeout=50000)
    tap("quest")
    wait("clue","NE")
    page.locator("#chart").get_by_text("Gate",exact=True).tap()
    wait("quest","Escort")
    wait("clue","Mill")
    tap("auto")
    wait("quest","Home 1/4")
    wait("hint","Cat home at Mill")
    print("PASS: English escort",flush=True)
    page.reload()
    tap("auto")
    tap("studio")
    for _ in range(6):
        if "bank 1" in page.locator("#position").inner_text(): break
        tap("slot")
    wish = page.locator("#wish").inner_text().split(" · ")[1].removesuffix(" side by side")
    for i,item in enumerate(wish.split(" ＋ ")):
        if i: tap("slot")
        page.locator("#item").select_option(label=item)
        tap("place")
    assert page.locator("#visit").is_enabled()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    if "--shots" in sys.argv: page.screenshot(path="docs/glyph-decor-en.png")
    tap("visit")
    wait("neighbor","New friend")
    tap("studio")
    wait("friendCount","Friends 1/8")
    tap("done")
    tap("mapOpen")
    assert page.locator(".pin").first.get_attribute("aria-label").startswith("Light 1,")
    assert not errors, errors
    print("PASS: English request and map",wish)
    browser.close()
