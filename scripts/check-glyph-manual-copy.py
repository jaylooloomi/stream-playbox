"""Share the current and previous nights without clipboard or popup access."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width":320,"height":568}, has_touch=True)
    page.set_default_timeout(10000)
    page.add_init_script("""
        Object.defineProperty(navigator,'clipboard',{value:{
            writeText: async () => {throw new DOMException('Denied','NotAllowedError')}
        }});
        window.prompt = () => null;
    """)
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&grove=0.500.2&mode=lite&private=hide"))
    field = page.locator("#manualCopy input")
    def check_link():
        field.wait_for()
        assert field.evaluate("e=>e.readOnly && document.activeElement===e && e.selectionStart===0 && e.selectionEnd===e.value.length")
        assert page.locator("#guide").evaluate("e=>e.scrollWidth<=e.clientWidth")
        return field.input_value()
    page.locator("#options").tap()
    page.locator("#share").tap()
    current = check_link()
    assert "?seed=16&grove=0.500.2#quay=" in current and "private" not in current
    page.locator("#next").tap()
    page.locator("#mapOpen").tap()
    assert field.count()==0
    page.locator("#recentNights summary").tap()
    page.locator("#recentNights button").tap()
    assert check_link()==current
    page.locator("#closeGuide").tap()
    guest = browser.new_page(viewport={"width":390,"height":844},has_touch=True)
    guest.goto(current)
    guest.locator("#auto").tap()
    guest.locator("#mapOpen").tap()
    assert "天燈祭" in guest.locator("#groveChoice option:checked").inner_text()
    print("PASS: manual copy, previous night, guest handoff")
    browser.close()
