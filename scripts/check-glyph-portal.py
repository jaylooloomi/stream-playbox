"""Check localized scene choices on the portal and visit each playable link."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.add_init_script("localStorage.setItem('pawty_portal_locale','zh-TW')")
    page.goto(sys.argv[1])
    guide = page.locator('[data-howto="living-pixels"]')
    links = page.locator(".howto-scenes a")
    for locale in ["zh-Hant","en","ja","ko"]:
        assert page.locator("html").get_attribute("lang")==locale
        guide.click()
        page.wait_for_function("document.querySelectorAll('.howto-scenes img').length===3 && [...document.querySelectorAll('.howto-scenes img')].every(i=>i.naturalWidth>0)")
        print(locale,links.all_inner_texts(),flush=True)
        for w,h in [(320,568),(667,375),(1280,720)]:
            page.set_viewport_size({"width":w,"height":h})
            assert page.locator("#howto-card").evaluate("e=>e.scrollWidth<=e.clientWidth")
            if "--shots" in sys.argv and w==320 and locale=="zh-Hant":
                page.screenshot(path="docs/glyph-guide.png")
        page.locator("#howto-cancel-btn").click()
        page.locator("#portal-lang-btn").click()
    page.set_viewport_size({"width":390,"height":844})
    for i,name in enumerate(["流螢之舞","白鷺歸巢","天燈祭"]):
        page.goto(sys.argv[1])
        guide.tap()
        links.nth(i).tap()
        page.wait_for_function("s=>document.querySelector('#hint')?.textContent.includes('今夜 '+s)",arg=name,timeout=15000)
    print("PASS: three playable scenarios")
    browser.close()
