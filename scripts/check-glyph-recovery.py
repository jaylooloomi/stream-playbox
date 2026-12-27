"""Exercise real WebGL context loss and restoration in Chromium."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
from io import BytesIO
from PIL import Image

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 640, "height": 420})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.add_init_script("""window.contexts=[];
        window.AudioContext=class extends AudioContext {
          constructor(){super();contexts.push(this)}
        }""")
    mode = "full" if "--full" in sys.argv else "lite"
    page.goto(urljoin(sys.argv[1], f"games/living-pixels/?mode={mode}&seed=16"))
    page.locator("#music").click()
    page.locator("#mixOpen").click()
    page.locator("#sound").click()
    page.locator("#mixClose").click()
    page.wait_for_function("contexts.length===2 && contexts.every(c=>c.state==='running')")
    page.evaluate("""() => {
        window.canvas = document.querySelector('canvas');
        window.loss = canvas.getContext('webgl2').getExtension('WEBGL_lose_context');
        loss.loseContext();
    }""")
    page.wait_for_function("canvas.getContext('webgl2').isContextLost()")
    score = page.locator("#score").text_content()
    page.wait_for_timeout(4200)
    print(score, page.locator("#score").text_content(), page.evaluate("contexts.map(c=>c.state)"), flush=True)
    assert page.locator("#score").text_content() == score
    assert page.locator("#recover").is_visible()
    page.keyboard.press("Escape")
    assert page.locator("#recover").is_visible()
    assert page.evaluate("contexts.every(c=>c.state==='suspended')")
    page.evaluate("loss.restoreContext()")
    page.wait_for_function("!canvas.getContext('webgl2').isContextLost() && !document.querySelector('#recover').open")
    page.wait_for_function("contexts.every(c=>c.state==='running')")
    page.wait_for_function("old=>document.querySelector('#score').textContent!==old",arg=score,timeout=45000)
    def check_scene():
        # Sample the playfield, excluding the HUD. A live score alone can
        # continue changing while a lost WebGL buffer still displays black.
        pixels = Image.open(BytesIO(page.screenshot(clip={"x": 120, "y": 140, "width": 400, "height": 140})))
        assert len(pixels.getcolors(56000)) > 60
    check_scene()
    page.locator("#music").click()
    page.wait_for_function("contexts[0].state==='suspended'")
    page.evaluate("loss.loseContext()")
    page.wait_for_function("document.querySelector('#recover').open")
    page.evaluate("""() => {
      Object.defineProperty(document, 'hidden', {configurable:true, value:true});
      document.dispatchEvent(new Event('visibilitychange'));
      loss.restoreContext();
    }""")
    page.wait_for_function("!document.querySelector('#recover').open")
    assert page.evaluate("contexts.every(c=>c.state==='suspended')")
    page.evaluate("delete document.hidden;document.dispatchEvent(new Event('visibilitychange'))")
    page.wait_for_function("contexts[0].state==='suspended' && contexts[1].state==='running'")
    page.wait_for_timeout(600)
    check_scene()
    assert not errors, errors
    print("PASS: resume tour and audio after context restoration")
    browser.close()
