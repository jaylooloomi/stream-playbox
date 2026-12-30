"""Check all twelve ages, language changes and actual story creation in every book."""
import csv
import os
import re
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8660/vtuber-playbox/')
output = Path(os.getenv('STORY_OUTPUT', '/tmp/story-age'))
output.mkdir(exist_ok=True, parents=True)
mobile = os.getenv('STORY_MOBILE') == '1'
device, width = ('mobile', 390) if mobile else ('desktop', 1280)
books = sorted((int(re.search(r'data-id="(\d+)"', f.read_text())[1]), f.parent.name)
               for f in (Path(__file__).resolve().parents[1] / 'games').glob('paper-*/index.html'))
assert len(books) == 20

with sync_playwright() as pw, (output / f'{device}.csv').open('w') as log:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    page = browser.new_page(is_mobile=mobile, has_touch=mobile, locale='zh-TW',
                            viewport={'width': width, 'height': 900})
    page.set_default_timeout(60000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    click = page.tap if mobile else page.click
    writer = csv.writer(log)
    writer.writerow(['book', 'language', 'width', 'age', 'stored', 'choices'])
    for book, slug in books:
        page.goto(base + 'games/' + slug + '/', wait_until='domcontentloaded')
        click('#tailor summary')
        previous = 5
        for index, lang in enumerate(['en', 'ja', 'ko', 'zh-TW']):
            click('#languageToggle')
            click(f'#languageMenu button[value="{lang}"]')
            assert page.input_value('#language') == lang
            assert page.input_value('#age') == str(previous)
            page.locator('#tailor').evaluate("e => e.scrollIntoView({behavior:'instant'})")
            click('#ageToggle')
            assert page.evaluate("""previous => {
              const menu = document.querySelector('#ageMenu');
              const items = Array.from(menu.querySelectorAll('button'));
              const rect = menu.getBoundingClientRect();
              return items.length === 12 && menu.querySelector('[aria-checked=true]').value === String(previous)
                && rect.left >= 0 && rect.right <= innerWidth && rect.bottom <= innerHeight + 1
                && document.documentElement.scrollWidth <= innerWidth
                && items.every((e,i) => e.value === String(i+1) && e.offsetHeight >= 44
                   && e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight);
            }""", previous)
            if book == 1:
                page.screenshot(path=output / f'{device}-{lang}.png')
            age = (book * 5 + index * 3) % 12 + 1
            click(f'#ageMenu button[value="{age}"]')
            assert page.is_hidden('#ageMenu')
            assert page.input_value('#age') == str(age)
            assert page.inner_text('#ageValue') == page.inner_text('#age option:checked')
            click('#wizard [type=submit]')
            stored = page.evaluate("n => JSON.parse(localStorage.getItem('paper.reader.v1.'+n)).profile.age", book)
            assert int(stored) == age and not errors, errors
            click('#tailor summary')
            previous = age
            writer.writerow([book, lang, width, age, stored, 12])
            log.flush()
        print(device, book, 'OK', flush=True)
    browser.close()
