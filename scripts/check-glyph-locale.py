"""Enter from each portal locale and try the primary controls on a narrow screen."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":320,"height":568},has_touch=True)
    page.set_default_timeout(20000)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    for lang, plant, star, show in [
        ("en","Plant","Caught","Lanterns"),
        ("ja","植える","星が","天灯祭"),
        ("ko","심기","성공","풍등 축제"),
        ("zh-Hant","種樹","接住了","天燈祭"),
    ]:
        page.goto(sys.argv[1])
        page.locator("#portal-lang-btn").click()
        page.locator('[data-howto="living-pixels"]').click()
        page.locator(".howto-scenes a").last.click()
        page.locator("#auto:not(:empty)").wait_for()
        assert page.locator("html").get_attribute("lang")==lang
        page.wait_for_function("s=>document.querySelector('#hint').textContent.includes(s)",arg=show)
        page.locator("#shootingStar").wait_for()
        if "--shots" in sys.argv: page.screenshot(path=f"tour-{lang}.png")
        assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
        page.keyboard.press("f")
        page.wait_for_function("s=>document.querySelector('#hint').textContent.includes(s)",arg=star)
        page.locator("#auto").tap()
        page.locator("#options").tap()
        assert page.locator("#next").inner_text()=={"en":"Next night","ja":"次の夜へ","ko":"다음 밤","zh-Hant":"換一夜"}[lang]
        assert page.locator("#guide").evaluate("e=>e.scrollWidth<=e.clientWidth")
        page.locator("#next").tap()
        page.wait_for_function("s=>document.querySelector('#build').textContent===s",arg=plant)
        page.locator("#build").tap()
        page.wait_for_function("s=>document.querySelector('#build').textContent!==s",arg=plant)
        print("PASS",lang,flush=True)
    assert not errors,errors
    browser.close()
