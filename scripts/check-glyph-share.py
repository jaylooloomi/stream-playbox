"""Check the host-to-guest journey with two independent browser profiles."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    host = browser.new_page(viewport={"width": 640, "height": 480})
    host.add_init_script("Object.defineProperty(navigator,'clipboard',{value:{writeText:async s=>window.link=s}})")
    host.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite&extra=private"))
    host.locator("#auto").click()
    # A new night starts on the bank. A slow machine may take over mid-bridge, where planting is off.
    host.locator("#options").click()
    host.locator("#next").click()
    host.locator("#seed").select_option("2")
    host.locator("#build").click()
    host.locator("#options").click()
    host.locator("#share").click()
    link = host.evaluate("window.link")
    assert "grove=" in link and "private" not in link and "mode=" not in link
    host.close()
    guest = browser.new_page(viewport={"width": 390, "height": 844})
    guest.goto(link)
    guest.wait_for_function("document.querySelector('#hint').textContent.includes('今夜 天燈祭')")
    guest.wait_for_function("document.querySelector('#hint').textContent.includes('天燈祭 ✦ 親手種樹可收藏')", timeout=100000)
    assert "◆" not in guest.locator("#journal").text_content()
    guest.wait_for_function("document.querySelector('#score').textContent.includes('第 2 夜')", timeout=45000)
    assert "今夜 天燈祭" not in guest.locator("#hint").text_content()
    browser.close()
    print("PASS: shared trees, guest ending, personal collection and next night")
