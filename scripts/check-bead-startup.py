"""Exercise a delayed and a failed dynamic import against local Vite."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=pw.chromium.executable_path,
                                args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 375, "height": 812})
    held = []
    page.route("**/bead-pen/main.ts*", lambda route: held.append(route))
    page.goto(sys.argv[1].rstrip("/") + "/games/bead-pen/#art=010203",
              wait_until="domcontentloaded")
    page.wait_for_selector("#boot")
    assert not page.is_visible("#schedule")
    assert not page.is_visible("#boot button")
    page.wait_for_selector("#boot button", timeout=18000)
    held.pop().abort()
    page.wait_for_selector("#recovery[open] #retry")
    assert "WebGL" not in page.inner_text("#recoveryText")
    with page.expect_request("**/bead-pen/main.ts*"):
        page.click("#retry")
    page.wait_for_selector("#boot")
    assert not page.is_visible("#schedule")
    held.pop().continue_()
    page.wait_for_selector("#boot", state="detached")
    assert page.url.endswith("#art=010203")
    page.click("#schedule")
    page.wait_for_selector("#editor[open]")
    browser.close()
    print("Startup delay, retry and first click passed")
