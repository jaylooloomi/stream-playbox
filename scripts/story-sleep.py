"""Check countdown persistence, cancellation and audio expiry across every locale."""
import csv
import os
import re
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8660/vtuber-playbox/')
output = Path(os.getenv('STORY_OUTPUT', '/tmp/story-sleep'))
output.mkdir(exist_ok=True, parents=True)
mobile = os.getenv('STORY_MOBILE') == '1'
device, width = ('mobile', 390) if mobile else ('desktop', 1280)
books = sorted((int(re.search(r'data-id="(\d+)"', f.read_text())[1]), f.parent.name)
               for f in (Path(__file__).resolve().parents[1] / 'games').glob('paper-*/index.html'))
assert len(books) == 20
titles = {'en': 'Sleep timer', 'ja': 'おやすみタイマー', 'ko': '취침 타이머', 'zh-TW': '睡眠定時器'}
deadline = "Number(sessionStorage.getItem('paper.sleep.until.v1'))"

with sync_playwright() as pw, (output / f'{device}.csv').open('w') as log:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox', '--disable-gpu'])
    page = browser.new_page(is_mobile=mobile, has_touch=mobile, locale='zh-TW', reduced_motion='reduce',
                            viewport={'width': width, 'height': 844 if mobile else 960})
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    click = page.tap if mobile else page.click
    writer = csv.writer(log)
    writer.writerow(['book', 'language', 'width', 'minutes', 'deadline', 'notice'])
    previous = 0
    for book, slug in books:
        page.goto(base + 'games/' + slug + '/', wait_until='domcontentloaded')
        page.wait_for_selector('#sleepTimer')
        for index, (lang, title) in enumerate(titles.items()):
            click('#moreOpen')
            click('#languageToggle')
            click(f'#languageMenu button[value="{lang}"]')
            assert page.input_value('#language') == lang
            assert page.evaluate(deadline) == previous
            assert page.locator('#sleepDialog').count() == 1
            assert page.locator('#sleepTimer[data-active]').count() == int(bool(previous))
            click('#sleepTimer')
            assert page.inner_text('#sleepTitle') == title
            assert page.is_visible('.sleep-cancel') == bool(previous)
            assert page.evaluate("""() => {
              const dialog = document.getElementById('sleepDialog');
              const r = dialog.getBoundingClientRect();
              return dialog.open && r.left >= 0 && r.top >= 0 && r.right <= innerWidth
                && r.bottom <= innerHeight && document.documentElement.scrollWidth <= innerWidth
                && [...dialog.querySelectorAll('button:not([hidden])')].every(b =>
                   b.offsetHeight >= 44 && b.scrollWidth <= b.clientWidth);
            }""")
            if book == 1:
                page.screenshot(path=output / f'{device}-{lang}.png')
            if book == 1:
                if mobile:
                    click('.sleep-close')
                else:
                    page.keyboard.press('Escape')
                assert page.is_hidden('#sleepDialog') and page.evaluate(deadline) == previous
                click('#sleepTimer')
            if previous:
                click('.sleep-cancel')
                assert not page.evaluate(deadline)
                click('#sleepTimer')
            minutes = (10, 20, 30)[(book + index) % 3]
            before = page.evaluate('Date.now()')
            click(f'#sleepDialog [data-minutes="{minutes}"]')
            started = page.evaluate(deadline) - minutes * 60000
            assert before <= started <= page.evaluate('Date.now()')
            click('#speak')
            page.wait_for_function("""() => document.querySelector('[data-play="playing"]')
                && document.querySelector('#subtitle').textContent
                && Number(document.querySelector('#mouth').getAttribute('ry')) > 1""")
            if book == 1 and index == 0:
                page.screenshot(path=output / f'{device}-playing.png')
            # Simulate returning from device sleep after the wall-clock deadline.
            page.evaluate("""() => {
              const now = Date.now;
              try {
                Date.now = () => now() + 1801000;
                document.dispatchEvent(new Event('visibilitychange'));
              } finally { Date.now = now; }
            }""")
            assert not page.evaluate(deadline)
            assert page.is_hidden('#halt') and page.is_hidden('#host')
            assert page.is_visible('#notice')
            notice = page.inner_text('#notice')
            assert notice and not errors, errors
            click('#sleepTimer')
            click('#sleepDialog [data-minutes="30"]')
            previous = page.evaluate(deadline)
            assert previous
            writer.writerow([book, lang, width, minutes, previous, notice])
            log.flush()
        print(device, book, 'OK', flush=True)
    browser.close()
