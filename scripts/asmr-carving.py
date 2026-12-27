"""Replay a fixed carving invitation across phone orientations in Chromium."""
import sys
from playwright.sync_api import sync_playwright

base = sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:5173/games/asmr/"


def verify(browser):
    page = browser.new_page(has_touch=True, is_mobile=True)
    page.set_default_timeout(8000)
    page.goto(base + "?sound=99&tray=v1-00000000")
    page.wait_for_selector("#copyTray")
    session = page.context.new_cdp_session(page)
    # First and last star centres on the original v1 zero-seed tray.
    for width, height, start, y, end in [
        (568, 320, 99, 115, 197),
        (320, 568, 98, 178, 222),
        (667, 375, 116, 135, 230),
    ]:
        page.set_viewport_size(dict(width=width, height=height))
        # Let rotation settle before testing a drag immediately followed by a tap.
        page.wait_for_timeout(650)
        assert page.evaluate("""() => ['copyTray','retryTray','reform'].every(id => {
          const el = document.getElementById(id), r = el.getBoundingClientRect()
          return [.25,.5,.75].every(t =>
            document.elementFromPoint(r.x+r.width/2,r.y+r.height*t) === el)
        })"""), (width, height)
        for event, points in [
            ("touchStart", [dict(x=start, y=y)]),
            ("touchMove", [dict(x=end, y=y)]),
            ("touchEnd", []),
        ]:
            session.send("Input.dispatchTouchEvent", dict(type=event, touchPoints=points))
        page.wait_for_selector("#hint:has-text('精雕')")
        assert "96%" in page.inner_text("#hint"), page.inner_text("#hint")
        page.tap("#retryTray")
        page.wait_for_selector("#hint:has-text('0/3')")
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
