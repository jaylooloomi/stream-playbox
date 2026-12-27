"""Run against a Vite root. Both tabs share one temporary browser profile."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport={"width": 640, "height": 480})
    url = urljoin(sys.argv[1], "games/living-pixels/?mode=lite&seed=16")
    key = "glyph-harbor.quay.v1"

    def editor(link):
        page = context.new_page()
        page.goto(link)
        page.locator("#studio").click()
        return page

    def saved(page):
        return page.evaluate("key => localStorage.getItem(key)", key)

    local = editor(url)
    guest = editor(url + "#quay=" + "3" * 24)
    local.locator("#item").select_option("6")
    local.locator("#place").click()
    first = saved(local)
    assert first.count("6") == 1
    guest.locator("#erase").click()
    assert saved(guest) == first
    guest.locator("#home").click()
    guest.locator("#east").click()
    guest.locator("#item").select_option("2")
    guest.locator("#place").click()
    both = saved(guest)
    assert sorted(both.replace("0", "")) == ["2", "6"], (first, both)
    local.wait_for_function("document.querySelector('#undo').disabled", timeout=5000)
    local.locator("#slot").click()
    local.locator("#place").click()
    assert sorted(saved(local).replace("0", "")) == ["2", "6", "6"]
    local.locator("#undo").click()
    assert saved(local) == both
    browser.close()
    print("PASS: guest isolation, current home, remote edit and undo")
