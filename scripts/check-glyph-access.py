"""Exercise map cues, keyboard navigation, motion preference and tab suspension."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width": 844, "height": 390}, reduced_motion="reduce")
    errors = []
    p.on("pageerror", lambda e: errors.append(str(e)))
    p.goto(urljoin(sys.argv[1], "games/living-pixels/?mode=lite&seed=16"))
    p.set_default_timeout(10000)
    key = p.keyboard.press
    key("m")
    assert p.locator("#guide").is_visible()
    assert p.locator(".pin:not(.lit)").first.inner_text()=="○"
    key("Tab")
    assert p.evaluate("document.activeElement.id")=="tipsTab"
    key("Enter")
    assert p.locator("#motion").get_attribute("aria-pressed")=="true"
    key("Tab")
    key("Tab")
    assert p.evaluate("document.activeElement.id")=="motion"
    key("Space")
    assert p.locator("#motion").get_attribute("aria-pressed")=="false"
    key("Escape")
    p.reload()
    p.locator("#options").click()
    assert p.locator("#motion").get_attribute("aria-pressed")=="false"
    p.locator("#motion").click()
    key("Escape")
    p.evaluate("""() => {
      Object.defineProperty(document,'hidden',{configurable:true,value:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    score = p.locator("#score").inner_text()
    p.wait_for_timeout(4500)
    assert p.locator("#score").inner_text()==score
    p.evaluate("""() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    p.wait_for_function("s=>document.querySelector('#score').innerText!==s",arg=score,timeout=18000)
    key("m")
    assert p.locator(".lit").first.inner_text()=="✓"
    assert not errors,errors
    print("PASS: keyboard, motion, map, simulated visibility changes")
    browser.close()
