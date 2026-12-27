"""Compare a stationary drawing before and after repeated WebGL resets."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from PIL import Image, ImageChops, ImageStat
from io import BytesIO

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=pw.chromium.executable_path,
                                args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 500})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(Path("playtest/Magnetic-Pen.html").resolve().as_uri())
    page.click("#clear")
    page.mouse.move(300, 250)
    page.mouse.down()
    page.mouse.move(500, 250, steps=12)
    page.mouse.up()
    page.mouse.move(0, 0)

    def capture():
        page.wait_for_timeout(900)
        return Image.open(BytesIO(page.screenshot())).convert("RGB")

    original = capture()
    assert max(ImageStat.Stat(original).stddev) > 20
    for cycle in range(3):
        page.evaluate("""() => {
          const gl = document.querySelector('canvas').getContext('webgl2')
          window.loss = gl.getExtension('WEBGL_lose_context')
          loss.loseContext()
        }""")
        page.wait_for_selector("#recovery[open]")
        page.wait_for_timeout(300)
        page.evaluate("loss.restoreContext()")
        page.wait_for_selector("#recovery", state="hidden")
        diff = ImageChops.difference(original, capture())
        print(cycle + 1, ImageStat.Stat(diff).rms)
        assert max(ImageStat.Stat(diff).rms) < 2
    # Ignore the changing undo/redo toolbar and hint when comparing the stroke.
    stroke = (260, 200, 540, 300)
    page.click("#undo")
    page.mouse.move(0, 0)
    removed = ImageChops.difference(original, capture())
    assert max(ImageStat.Stat(removed.crop(stroke)).rms) > 2
    page.click("#redo")
    page.mouse.move(0, 0)
    restored = ImageChops.difference(original, capture())
    assert max(ImageStat.Stat(restored.crop(stroke)).rms) < 2
    assert not errors, errors
    browser.close()
