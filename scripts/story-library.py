"""Exercise shelf and reader favorites across two tabs, four locales and 20 books."""
import json
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8660/vtuber-playbox/')
output = Path(os.getenv('STORY_OUTPUT', '/tmp/story-library'))
output.mkdir(exist_ok=True, parents=True)
mobile = os.getenv('STORY_MOBILE') == '1'
device, width = ('mobile', 390) if mobile else ('desktop', 1280)
results = []

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox', '--disable-gpu'])
    context = browser.new_context(is_mobile=mobile, has_touch=mobile, locale='zh-TW', reduced_motion='reduce',
                                  viewport={'width': width, 'height': 844 if mobile else 960})
    context.set_default_timeout(90000)
    errors = []
    context.on('weberror', lambda event: errors.append(str(event.error)))
    shelf = context.new_page()
    shelf.goto(base + '#paper', wait_until='domcontentloaded')
    shelf.wait_for_selector('#paper li')
    links = shelf.locator('#paper li a').evaluate_all('els => els.map(e => e.href)')
    assert len(set(links)) == 20
    library = shelf.locator('.paper-library button')
    for i in range(4):
        shelf.locator('.paper-groups button').first.click()
        hearts = shelf.locator('#paper li:visible [data-favorite]')
        assert hearts.count() == 20
        hearts.evaluate_all('buttons => buttons.forEach(b => b.click())')
        library.first.click()
        assert shelf.locator('#paper li:visible [data-favorite][aria-pressed=true]').count() == 20
        if not i:
            shelf.screenshot(path=output / f'{device}-favorites.png')
        hearts.evaluate_all('buttons => buttons.forEach(b => b.click())')
        assert shelf.locator('#paper li:visible').count() == 0
        shelf.evaluate("document.querySelector('#portal-lang-btn').click()")

    library.nth(1).click()
    reader = context.new_page()
    for book, url in enumerate(links, 1):
        reader.goto(url, wait_until='domcontentloaded')
        reader.wait_for_selector('#favoriteStory')
        rows = reader.evaluate("""book => {
          const rows = [];
          const el = selector => document.querySelector(selector);
          const hit = selector => {
            const button = el(selector);
            if (!button.offsetWidth || button.disabled) throw Error(selector);
            button.click();
          };
          for (const lang of ['zh-TW','en','ja','ko']) {
            hit('#moreOpen');
            hit('#languageToggle');
            hit('#languageMenu button[value="' + lang + '"]');
            if(el('#moreSheet').open)hit('#moreSheet .sheetClose');
            const heart = el('#favoriteStory');
            if (el('#language').value !== lang || heart.getAttribute('aria-pressed') !== 'false')
              throw Error('Unexpected initial state');
            hit('#favoriteStory');
            if (heart.getAttribute('aria-pressed') !== 'true' || JSON.parse(localStorage['paper.favorites.v1'])[0] !== book)
              throw Error('Favorite not saved');
            const recent = Array.from({length: book}, (_,i) => book - i);
            if (JSON.stringify(recent) !== localStorage['paper.recent.v1']) throw Error('Recent order');
            if (document.documentElement.scrollWidth > innerWidth) throw Error('Overflow');
            rows.push({book, lang, label: heart.textContent.trim()});
            if (lang !== 'ko') hit('#favoriteStory');
          }
          return rows;
        }""", book)
        shelf.wait_for_selector(f'#paper li:first-child [data-favorite="{book}"][aria-pressed=true]')
        results.extend(rows)
        print(device, book, len(rows), flush=True)
    shelf.on('dialog', lambda dialog: dialog.accept())
    shelf.locator('.paper-clear').click()
    assert shelf.locator('#paper li:visible').count() == 0
    library.first.click()
    assert shelf.locator('#paper li:visible').count() == 20
    assert len(results) == 80 and not errors, errors
    (output / f'{device}.json').write_text(json.dumps(results, ensure_ascii=False, indent=2))
    browser.close()
