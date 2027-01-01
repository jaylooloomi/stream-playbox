"""Exercise legacy migration, separate bookmarks, editing and local-only dedications."""
import json
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8732/vtuber-playbox/').rstrip('/') + '/'
out = Path(os.getenv('STORY_OUTPUT', '/tmp/studio-check'))
out.mkdir(exist_ok=True, parents=True)
url = base + 'games/paper-bedtime/'
key = 'paper.reader.v1.1'


def check(browser, mobile):
    width = 390 if mobile else 1280
    c = browser.new_context(viewport={'width': width, 'height': 900}, is_mobile=mobile,
                            has_touch=mobile, locale='zh-TW', reduced_motion='reduce')
    p = c.new_page()
    failures = []
    p.on('pageerror', lambda err: failures.append(str(err)))
    p.on('dialog', lambda dialog: dialog.accept())
    p.set_default_timeout(45000)
    click = p.tap if mobile else p.click
    p.goto(url, wait_until='domcontentloaded')
    p.wait_for_selector('#cinemaToggle')
    legacy = {'page': 4, 'format': 'full', 'profile': None,
              'other': {'page': 2, 'format': 'full', 'profile': {
                  'child': 'Sky', 'age': '5', 'pal': '月兔', 'feeling': 'happy'}}}
    p.evaluate('([k,s])=>localStorage.setItem(k,JSON.stringify(s))', [key,legacy])
    p.reload(wait_until='domcontentloaded')
    click('#studioOpen')
    assert p.locator('#myStories article').count() == 1
    click('#myStories article button:first-child')
    assert 'Sky' in p.title() and p.inner_text('#folio') == '3 / 20'
    click('#studioOpen')
    p.fill('[name=child]', '小葵')
    p.fill('[name=cover]', '小葵的星光森林')
    p.fill('[name=note]', '親愛的小葵，晚安。')
    click('#wizard fieldset label:nth-of-type(2)')
    click('.coat-set label:nth-of-type(2)')
    p.locator('.studio-preview').scroll_into_view_if_needed()
    p.screenshot(path=out / f'cover-{width}.jpg')
    click('#wizard [type=submit]')
    assert p.title() == '小葵的星光森林'
    assert '親愛的小葵，晚安。' in p.text_content('#fullText')
    assert p.get_attribute('main', 'data-coat') == 'berry'
    assert p.locator('.stand[data-actor=bear]').count() > 0
    click('#next')
    p.reload(wait_until='domcontentloaded')
    click('#studioOpen')
    assert p.locator('#myStories article').count() == 2
    p.locator('#myStories').scroll_into_view_if_needed()
    p.screenshot(path=out / f'shelf-{width}.jpg')
    for lang in ['en', 'ja', 'ko', 'zh-TW']:
        click('#studioSheet .sheetClose')
        click('#moreOpen')
        click('#languageToggle')
        click(f'#languageMenu [value="{lang}"]')
        click('#studioOpen')
        assert p.locator('#myStories article').count() == 2
        assert p.input_value('[name=note]') == '親愛的小葵，晚安。'
        assert p.evaluate('document.documentElement.scrollWidth<=innerWidth')
        assert p.inner_text('#folio') == '2 / 20'
        print(width, lang, 'passed', flush=True)
    p.fill('[name=cover]', '<b>New</b>')
    click('.coat-set label:nth-of-type(3)')
    click('#updateStory')
    assert p.title() == '<b>New</b>' and p.get_attribute('main','data-coat') == 'blue'
    click('#studioOpen')
    assert p.locator('#myStories article').count() == 2
    click('#myStories article:nth-child(2) button:first-child')
    assert 'Sky' in p.title() and p.inner_text('#folio') == '3 / 20'
    click('#studioOpen')
    click('#myStories article:first-child button:last-child')
    assert p.inner_text('#folio') == '5 / 20'
    assert len(json.loads(p.evaluate('k=>localStorage.getItem(k)',key))['stories']) == 1
    click('#studioOpen')
    click('#resumeCustom')
    assert p.title() == '<b>New</b>'
    click('#speak')
    p.wait_for_function("document.querySelector('#subtitle').textContent.includes('親愛的')")
    click('#halt')
    click('#studioOpen')
    click('#forget')
    assert not p.evaluate('k=>localStorage.getItem(k)',key)
    assert not failures, failures
    print(width, 'switch/edit/delete/note passed', flush=True)
    c.close()


with sync_playwright() as driver:
    browser = driver.chromium.launch(executable_path=shutil.which('chromium'), args=['--no-sandbox'])
    for mobile in [True,False]:
        check(browser, mobile)
    browser.close()
