"""Finish the same challenge in two tabs, higher score first."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=pw.chromium.executable_path,
                                 args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport={"width": 375, "height": 680})
    first, second = context.new_page(), context.new_page()
    url = sys.argv[1].rstrip("/") + "/games/bead-pen/#quiz=06n0dr0kv0rz0z3"
    for page in (first, second):
        page.goto(url)
        page.wait_for_selector("#start")
        assert not page.is_visible("#answers")
        assert page.locator("#recap button").count() == 0

    def play(page, correct):
        page.bring_to_front()
        page.click("#start")
        for i in range(5):
            page.wait_for_selector("#answers button:enabled")
            page.keyboard.press("1" if i < correct else "2")
            page.wait_for_selector("#answers button:first-child.right")
        page.wait_for_selector("#invite")
        assert page.locator("#recap .hit").count() == correct
        return int(page.evaluate("localStorage.getItem('bead-pen:best')"))

    high = play(first, 5)
    stored = play(second, 1)
    print("First tab best", high, "after second tab", stored)
    assert stored == high and high >= 500
    assert str(high) in second.inner_text("#summary")
    browser.close()
