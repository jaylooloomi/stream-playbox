"""Hold uncached paintings while rapidly changing sounds in the Vite dev server."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page()
    page.set_default_timeout(8000)
    page.goto(os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/'))
    page.wait_for_selector('#art img[data-scene="1"]')
    page.wait_for_timeout(150)
    held = []
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    page.route('**/paintings/*.webp', lambda route: held.append(route))
    page.evaluate("""async () => {
      for (let i=0;i<12;i++) {
        document.querySelector('#next').click()
        await new Promise(resolve=>setTimeout(resolve,25))
      }
    }""")
    page.wait_for_timeout(350)
    last = str(int(page.inner_text('#meta').split('✦')[1].split('/')[0]))
    print('requests', len(held), [r.request.url.split('/')[-1] for r in held])
    assert page.locator('#art img').first.get_attribute('data-scene') == '1'
    # One slow click may outlast the burst window; twelve clicks must not queue twelve paintings.
    assert 2 <= len(held) <= 4
    assert held[-1].request.url.endswith(f'/{last}-hd.webp')
    held[-1].continue_()
    page.wait_for_selector(f'#art img[data-scene="{last}"]')
    for route in held[:-1]:
        route.abort()
    page.wait_for_timeout(650)
    assert page.locator('#art img').first.get_attribute('data-scene') == last
    assert not errors, errors
    browser.close()
