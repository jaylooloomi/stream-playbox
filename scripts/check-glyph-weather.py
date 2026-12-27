"""Verify deterministic seasonal rendering in a fixed view on a Vite server."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 320})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    def fixed(route):
        response = route.fetch()
        source = response.text().replace("  const dt = last ?", "  const dt = 0; //")
        source = source.replace("atmosphere.update(clock,", "atmosphere.update(window.age ?? 1,")
        # The glyph dead band remembers the previous frame. Compare raw glyphs.
        token = "uniforms.reuse.value = historyNight === night;"
        assert token in source
        source = source.replace(token, "uniforms.reuse.value = false;")
        route.fulfill(response=response, body=source)
    page.route("**/living-pixels/main.js*", fixed)
    for i in range(4):
        page.goto(urljoin(sys.argv[1], f"games/living-pixels/?mode=lite&seed={16+i}&clean=1"))
        page.wait_for_selector("#score:not(:empty)",state="attached")
        def capture(age):
            page.evaluate("v=>window.age=v",age)
            page.wait_for_timeout(350)
            return page.screenshot()
        first = capture(1)
        assert first != capture(3)
        assert first == capture(1)
        if "--shots" in sys.argv:
            with open(f"docs/glyph-season-{i}.png","wb") as f: f.write(first)
        print(page.locator("#score").text_content(),flush=True)
    assert not errors, errors
    browser.close()
