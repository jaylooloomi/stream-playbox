"""Check the first action, its outcome and handoff on a small touch display."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    p = browser.new_page(viewport={"width":320,"height":568},has_touch=True)
    p.goto(sys.argv[1])
    for lang, action, show in [
        ("zh-TW", "點地面接手，靠近青燈", "流螢之舞"),
        ("en", "Tap to take over", "Fireflies"),
        ("ja", "タップで操作", "蛍の舞"),
        ("ko", "탭해서 조작", "반딧불 춤"),
    ]:
        p.evaluate("lang=>localStorage.setItem('pawty_portal_locale',lang)",lang)
        p.goto(urljoin(sys.argv[1],"games/living-pixels/?mode=lite&seed=16"))
        p.wait_for_function("action=>document.querySelector('#hint').textContent.includes(action)",arg=action,timeout=8000)
        assert show in p.locator("#hint").inner_text()
        assert p.evaluate("""()=>{
          const title=document.querySelector('.brand b');
          const range=document.createRange();
          range.selectNodeContents(title);
          const hint=document.querySelector('#hint').getBoundingClientRect();
          return range.getClientRects().length===1 &&
            title.getBoundingClientRect().right < document.querySelector('#mapOpen').getBoundingClientRect().left &&
            document.documentElement.scrollWidth<=innerWidth &&
            hint.top>innerHeight*.7;
        }"""),lang
        # Aim toward the north bank. While on the bridge the game correctly
        # replaces the planting preview with directions to the shore.
        before = p.locator("#auto").inner_text()
        p.touchscreen.tap(90,235)
        p.wait_for_function("before=>document.querySelector('#auto').innerText!==before",
                            arg=before,timeout=3000)
        p.wait_for_function("""([action,show])=>{
          const text=document.querySelector('#hint').innerText;
          return !document.querySelector('#build').disabled &&
            !text.includes(action) && text.includes(show);
        }""",arg=[action,show],timeout=8000)
        print(lang,"PASS",flush=True)
    browser.close()
