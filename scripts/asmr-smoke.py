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
    page.goto(base)
    page.wait_for_function("document.querySelector('#art img')?.naturalWidth===941")
    page.click("#play")
    for width, height, pixels in [(568,320,1672),(960,540,1672),(375,667,941)]:
        page.set_viewport_size({"width":width,"height":height})
        page.wait_for_function("document.querySelector('#art img')?.naturalWidth===" + str(pixels))
        assert page.inner_text("#play") == "Ⅱ"
    page.goto(urljoin(base, "?mix=106-78,21-42,24-20"))
    page.click("#play")
    page.click("#open")
    assert page.locator(".pick").count() == 141
    for width, height in [(320, 568), (568, 320), (980, 700), (375, 667)]:
        page.set_viewport_size({"width": width, "height": height})
        assert page.locator("#list").evaluate(
            "el=>el.clientHeight>100 && el.scrollWidth<=el.clientWidth"
        )
    assert page.locator(".shortcuts button").count() == 6
    for word in ["錦鯉", "金環", "水面波紋"]:
        page.fill("#search", word)
        assert page.locator(".shortcuts").count() == 0
        assert page.locator(".pick").count() == 8
    page.fill("#search", "")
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
        page.wait_for_selector('#choices button:enabled')
        page.keyboard.press("2")
        page.click("#advance")
    assert page.locator("#recap button").count() == 5
    page.click("#quiz")
    assert page.inner_text("#title") == "動力沙"
    page.click("#play")
    page.goto(urljoin(base, "?sound=66"))
    page.wait_for_selector("#echo")
    page.evaluate("""() => {
      window.lights = []
      new MutationObserver(records => {
        for (const r of records) if (r.target.classList.contains("lit"))
          lights.push(r.target.textContent)
      }).observe(document.querySelector("#pads"), {
        subtree: true, attributes: true, attributeFilter: ["class"]
      })
    }""")
    page.context.grant_permissions(["clipboard-read", "clipboard-write"])
    page.click("#invite")
    page.wait_for_function("document.querySelector('#invite').textContent==='已複製'")
    link = page.evaluate("navigator.clipboard.readText()")
    assert link.startswith(base + "?sound=66&echo=")
    previous = ""
    for size in [3,3,4,5,6,7]:
        page.evaluate("lights.length=0")
        page.tap("#echo")
        page.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')",timeout=20000)
        keys = page.evaluate("lights.join('')")
        assert len(keys) == size and keys.startswith(previous), (keys, previous)
        if not previous:
            page.keyboard.press("1" if keys[0] != "1" else "2")
            assert "重試" in page.inner_text("#echo")
        else:
            page.locator("#pads button").nth(int(keys[0])-1).tap()
            for key in keys[1:]:
                page.keyboard.press(key)
            assert "全" in page.inner_text("#hint")
        previous = keys
    assert "五關全過" in page.inner_text("#hint")
    assert "失誤 1 次" in page.inner_text("#hint")
    peer = browser.new_page(viewport={"width":568,"height":320})
    peer.goto(link)
    peer.wait_for_selector("#echo")
    assert peer.inner_text("#echo") == "開始同題"
    assert peer.inner_text("#play") == "▶"
    for size in range(3,8):
        peer.click("#echo")
        peer.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')",timeout=20000)
        for key in previous[:size]:
            peer.keyboard.press(key)
        assert "全" in peer.inner_text("#hint")
    assert "失誤 0 次" in peer.inner_text("#hint")
    peer.close()
    page.click("#echo")
    page.click("#play")
    page.wait_for_timeout(900)
    assert page.inner_text("#play") == "▶" and not page.locator("#pads .lit").count()
    page.click("#quiz")
    assert not page.is_visible("#pads")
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
