"""Download each volume, close its tab, then open and play it without networking."""
import json
import os
import re
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8660/vtuber-playbox/').rstrip('/')
out = Path(os.getenv('STORY_OUTPUT', '/tmp/story-offline'))
out.mkdir(exist_ok=True, parents=True)
mobile = os.getenv('STORY_MOBILE') == '1'
device = 'mobile' if mobile else 'desktop'
books = sorted((int(re.search(r'data-id="([0-9]+)"', f.read_text())[1]), f.parent.name)
               for f in (Path(__file__).resolve().parents[1] / 'games').glob('paper-*/index.html'))
assert len(books) == 20
results = []


def exercise(context, book, slug):
    context.set_offline(False)
    record = {'book': book, 'plays': [], 'errors': [], 'passed': False}
    results.append(record)
    url = f'{base}/games/{slug}/'
    errors.clear()
    page = context.new_page()
    try:
        page.goto(url, wait_until='domcontentloaded')
        (page.tap if mobile else page.click)('#moreOpen')
        (page.tap if mobile else page.click)('#tab-offline')
        (page.tap if mobile else page.click)('#saveSelected')
        page.wait_for_selector('#offlineBook[data-state="ready"]', timeout=180000)
        page.close()
        context.set_offline(True)
        page = context.new_page()
        click = page.tap if mobile else page.click
        page.on('requestfailed', lambda req: record['errors'].append(req.url)
                if req.url.startswith(base) and req.failure != 'net::ERR_ABORTED' else None)
        response = page.goto(url, wait_until='domcontentloaded')
        assert response.ok and response.from_service_worker
        page.wait_for_selector('#offlineBook[data-state="ready"]', state='attached')

        def play(lang, mode):
            page.wait_for_function("document.querySelector('#plate').naturalWidth > 0")
            assert page.input_value('#language') == lang
            click('#speak')
            signal = page.wait_for_function("""() => {
                const subtitle = document.querySelector('#subtitle').textContent;
                const mouth = Number(document.querySelector('#mouth').getAttribute('ry'));
                if (subtitle && mouth > 1)
                    return {subtitle, mouth};
            }""").json_value()
            if mode != 'custom':
                assert not page.inner_text('#notice')
            assert page.is_visible('#subtitle') and page.is_visible('#plate')
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
            record['plays'].append(dict(lang=lang, mode=mode, **signal))
            if book == 1 or lang == 'zh-TW':
                page.screenshot(path=out / f'{device}-{book:02}-{mode}-{lang}.jpg', quality=76)
            click('#halt')

        for lang in ('zh-TW', 'en', 'ja', 'ko'):
            if page.input_value('#language') != lang:
                click('#moreOpen')
                click('#languageToggle')
                click(f'#languageMenu button[value="{lang}"]')
            play(lang, 'full')
        if book == 1:
            click('#moreOpen')
            click('#edition')
            play(lang, 'short')
            click('#studioOpen')
            click('#wizard [type=submit]')
            click('#moreOpen')
            assert page.is_hidden('#edition')
            click('#moreSheet .sheetClose')
            play(lang, 'custom')
        if book == len(books):
            page.once('dialog', lambda dialog: dialog.accept())
            click('#moreOpen')
            click('#tab-offline')
            click('#offlineBook[data-state="ready"]')
            page.wait_for_selector('#offlineBook[data-state="idle"]')
            assert not page.evaluate("url => caches.match(url).then(Boolean)", url)
            record['removed'] = True
            page.goto(f'{base}/games/{books[0][1]}/', wait_until='domcontentloaded')
            page.wait_for_selector('#offlineBook[data-state="ready"]', state='attached')
            page.wait_for_function("document.querySelector('#plate').naturalWidth > 0")
            record['first_book_retained'] = True
        record['errors'].extend(errors)
        assert not record['errors'], record['errors']
        record['passed'] = True
    except Exception as exc:
        record['errors'].append(str(exc))
        if not page.is_closed():
            page.screenshot(path=out / f'{device}-{book:02}-error.jpg', timeout=5000)
    finally:
        page.close()
        (out / f'{device}.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))
        print(device, book, len(record['plays']), record['passed'], record['errors'][:3], flush=True)


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    context = browser.new_context(is_mobile=mobile, has_touch=mobile, locale='zh-TW',
                                  reduced_motion='reduce',
                                  viewport={'width': 390 if mobile else 1280, 'height': 900})
    context.set_default_timeout(90000)
    errors = []
    context.on('weberror', lambda error: errors.append(str(error.error)))
    for number, name in books:
        exercise(context, number, name)
        if not results[-1]['passed']:
            raise SystemExit(1)
    browser.close()
