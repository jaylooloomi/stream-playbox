"""Playwright regression checks against the running ASMR page (dev or Pages)."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173/games/asmr/"
if not base.endswith("/"):
    raise ValueError("Pass the ASMR page URL with a trailing slash")

def verify(browser):
    page = browser.new_page(viewport={"width": 360, "height": 640}, has_touch=True)
    page.set_default_timeout(10000)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(urljoin(base, "?mix=106-78,21-42,24-20"))
    page.click("#play")
    page.click("#open")
    assert page.locator(".pick").count() == 141
    for width, height in [(320, 568), (568, 320), (980, 700), (375, 667)]:
        page.set_viewport_size({"width": width, "height": height})
        assert page.locator("#list").evaluate(
            "el=>el.clientHeight>100 && el.scrollWidth<=el.clientWidth"
        )
    page.get_by_text("✦ 互動", exact=True).click()
    assert page.locator(".pick").count() >= 14
    page.locator(".choice button").nth(2).click()
    page.get_by_text("♥ 收藏", exact=True).click()
    assert page.locator(".pick").count() == 1
    page.locator(".choice button").nth(1).click()
    assert page.inner_text("#play") == "▶"
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ'")
    assert page.inner_text("#title") == "水滴"
    page.click("#close")
    page.click("#tune")
    assert page.locator("#tracks input").evaluate_all(
        "inputs=>inputs.map(input=>input.valueAsNumber)"
    ) == [78, 42, 20]
    page.click("#done")
    page.click("#open")
    page.select_option("#category", "水聲")
    assert page.locator(".pick").count() == 8
    page.get_by_text("全部", exact=True).click()
    page.fill("#search", "099")
    page.locator(".pick").click()
    for key in "12345":
        page.keyboard.press(key)
    assert "三顆星" in page.inner_text("#hint")
    page.keyboard.press("r")
    assert "0/3" in page.inner_text("#hint")
    page.click("#quiz")
    assert not page.locator("#reform").is_visible()
    for _ in range(5):
        assert page.locator("#choices button").count() == 3
        page.keyboard.press("2")
        page.locator("#choices button").click()
    assert page.locator("#recap button").count() == 5
    page.click("#quiz")
    assert page.inner_text("#title") == "動力沙"
    page.click("#play")
    assert not errors, errors
    page.close()

if __name__ == "__main__":
    with sync_playwright() as pw:
        for flag in ("--enable-unsafe-swiftshader", "--disable-webgl"):
            browser = pw.chromium.launch(args=[flag])
            try:
                verify(browser)
                print(flag, "passed")
            finally:
                browser.close()
