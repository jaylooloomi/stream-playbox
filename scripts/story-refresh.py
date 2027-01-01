"""Collect offline download and repair evidence on a production build."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8711/vtuber-playbox/').rstrip('/') + '/'
out = Path(os.getenv('STORY_OUTPUT', '/workspace/refresh-qa'))
out.mkdir(exist_ok=True, parents=True)
url = base + 'games/paper-bedtime/'


def exercise(browser, width):
    mobile = width < 600
    c = browser.new_context(viewport={'width': width, 'height': 890}, is_mobile=mobile,
                            has_touch=mobile, reduced_motion='reduce', locale='zh-TW')
    c.set_default_timeout(120000)
    errors = []
    c.on('weberror', lambda e: errors.append(str(e.error)))
    p = c.new_page()
    p.goto(url, wait_until='domcontentloaded')
    click = p.tap if mobile else p.click
    click('#moreOpen')
    click('#offlineOptions summary')
    for lang in ['en', 'ja', 'ko']:
        click(f'#offlineOptions [value={lang}]')
    p.wait_for_function("document.querySelector('#offlineSize').textContent.includes('MB')")
    p.screenshot(path=out / f'{width}-options.png', full_page=True)
    click('#saveSelected')
    p.wait_for_selector('#offlineBook[data-state=ready]')
    print(width, 'one language', p.inner_text('#downloadStatus'))
    book_list = "async () => (await (await caches.open('paper-library-v1')).match(location.href)).json()"
    original = p.evaluate(book_list)
    assert any('night/zh/1.bin' in f for f in original)
    assert not any('night/en/1.bin' in f for f in original)
    for lang in ['en', 'ja', 'ko']:
        click(f'#offlineOptions [value={lang}]')
    c.route('**/night/en/1.bin', lambda r: r.fulfill(status=200, body='broken'))
    click('#saveSelected')
    p.wait_for_selector('#offlineBook[data-state=ready]')
    assert original == p.evaluate(book_list)
    print(width, 'broken transfer', p.inner_text('#downloadStatus'))
    c.unroute('**/night/en/1.bin')
    for lang in ['en','ja','ko']:
        if not p.is_checked(f'#offlineOptions [value={lang}]'):
            click(f'#offlineOptions [value={lang}]')
    click('#saveSelected')
    p.wait_for_selector('#offlineBook[data-state=ready]')
    assert any('night/en/1.bin' in f for f in p.evaluate(book_list))
    p.evaluate("""async base => {
      const list = await (await (await caches.open('paper-library-v1')).match(location.href)).json();
      const cache = await caches.open('paper-files:' + base);
      await cache.put(list.find(s=>s.includes('night/ko/1.bin')),new Response('damaged'));
      await cache.delete(list.find(s=>s.includes('voice/1.json')));
    }""", base)
    click('#saveSelected')
    p.wait_for_selector('#offlineBook[data-state=ready]')
    assert p.evaluate("""async base => {
      const list = await (await (await caches.open('paper-library-v1')).match(location.href)).json();
      const cache = await caches.open('paper-files:' + base);
      const audio = await cache.match(list.find(s=>s.includes('night/ko/1.bin')));
      return (await audio.arrayBuffer()).byteLength > 50000 && !!await cache.match(list.find(s=>s.includes('voice/1.json')));
    }""", base)
    print(width, 'repair OK')
    if mobile:
        click('#saveAll')
        click('#pauseDownload')
        p.wait_for_function("document.querySelector('#pauseDownload').textContent==='繼續'")
        click('#cancelDownload')
        p.wait_for_selector('#offlineBook[data-state=ready]')
        assert count_books(p) == 1
        click('#saveAll')
        click('#pauseDownload')
        click('#pauseDownload')
        p.wait_for_selector('#offlineBook[data-state=ready]', timeout=300000)
        assert count_books(p) == 20
        print(width, 'pause, cancel, resume all 20 OK')
    p.close()
    c.set_offline(True)
    p = c.new_page()
    click = p.tap if mobile else p.click
    assert p.goto(url, wait_until='domcontentloaded').from_service_worker
    p.wait_for_selector('#offlineBook[data-state=ready]', state='attached')
    for lang in ['zh-TW','en','ja','ko']:
        if p.input_value('#language') != lang:
            click('#moreOpen')
            click('#languageToggle')
            click(f'#languageMenu button[value="{lang}"]')
        click('#speak')
        p.wait_for_function("document.querySelector('#subtitle').textContent && +document.querySelector('#mouth').getAttribute('ry')>1")
        click('#halt')
        click('#moreOpen')
        click('#offlineOptions summary')
        p.screenshot(path=out / f'{width}-{lang}.png', full_page=True)
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        click('#moreSheet .sheetClose')
        print(width, 'offline OK',lang)
    assert not errors, errors
    c.close()


def count_books(page):
    return page.evaluate("async () => (await (await caches.open('paper-library-v1')).keys()).length")


with sync_playwright() as pw:
    b = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    for w in [390, 1280]:
        exercise(b, w)
    b.close()
