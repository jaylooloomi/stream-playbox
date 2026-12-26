"""Accelerate the Vite walk loop and capture the actual sixth-lamp celebration."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 720, "height": 450})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))

    def accelerate(route):
        response = route.fetch()
        source = response.text()
        token = "  const steps = Math.max(1, Math.ceil(dt / 0.06));"
        assert token in source
        source = source.replace(token, """
          if (!window.ready) {
            for (let i=0; i<3600 && (!win || clock-win<2.5); i++) {
              clock += 1/30;
              walk(1/30);
            }
            window.ready = true;
          }
          const steps = 0;
        """)
        route.fulfill(response=response, body=source)

    page.route("**/living-pixels/main.js*", accelerate)
    for kind, name in enumerate(["流螢之舞", "白鷺歸巢", "天燈祭"]):
        url = f"games/living-pixels/?seed=16&mode=lite&clean=1&grove=-400.-400.{kind}"
        page.goto(urljoin(sys.argv[1], url))
        page.wait_for_function("window.ready")
        assert "6/6" in page.locator("#score").text_content()
        assert name in page.locator("#hint").text_content()
        if "--shots" in sys.argv:
            page.screenshot(path=f"docs/glyph-finale-{kind}.png")
        print("PASS", name, flush=True)
    assert not errors, errors
    browser.close()
