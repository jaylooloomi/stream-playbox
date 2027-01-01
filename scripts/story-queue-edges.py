"""Test playlist error paths against the production bundle."""
import os
import shutil
from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8713/vtuber-playbox/').rstrip('/') + '/'
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    context = browser.new_context(is_mobile=True, has_touch=True, locale='zh-TW',
                                  viewport={'width':390,'height':844})
    page = context.new_page()
    page.set_default_timeout(120000)
    page.goto(base+'games/paper-bedtime/',wait_until='domcontentloaded')
    page.wait_for_selector('#offlineBook[data-state=idle]', state='attached')
    page.evaluate("""() => {
        const click = selector => document.querySelector(selector).click();
        click('#nightQueue .volumes button:nth-child(2)');
        click('#sleepTimer');
        click('[data-minutes="10"]');
        const now = Date.now;
        Date.now = () => now()+600002;
        click('#nightQueue footer button:last-child');
        Date.now = now;
    }""")
    assert page.get_attribute('main','data-play') is None
    assert '晚安' in page.text_content('#notice')
    print('Timer stopped playlist at the deadline')
    page.evaluate("""() => {
        document.querySelector('#offlineBook').click();
        document.querySelector('#pauseDownload').click();
    }""")
    page.wait_for_function("document.querySelector('#pauseDownload').textContent.includes('繼續')")
    page.evaluate("document.querySelector('#nightQueue footer button:last-child').click()")
    page.wait_for_url('**/paper-adventure/')
    page.wait_for_selector('#offlineBook[data-state=idle]', state='attached')
    page.click('#halt')
    page.click('#moreOpen')
    page.click('#tab-offline')
    page.click('#saveSelected')
    page.wait_for_selector('#offlineBook[data-state=ready]')
    page.click('#moreSheet .sheetClose')
    print('Writer lock released on book change')
    context.set_offline(True)
    page.evaluate("""async () => {
        const index = await caches.open('paper-library-v1');
        const saved = await (await index.match(location.href)).json();
        const files = await caches.open('paper-files:' + new URL('../../',location.href).href);
        const voice = saved.find(key=>key.includes('night/zh/2.bin'));
        if (!voice || !await files.delete(voice)) throw Error('Expected saved recording');
        document.querySelector('#nightQueue footer button:last-child').click();
    }""")
    page.wait_for_function("document.querySelector('#nightQueue [role=status]').textContent.includes('尚未下載')")
    assert page.get_attribute('main','data-play') is None
    print('Missing offline audio blocked before autoplay')
    browser.close()
