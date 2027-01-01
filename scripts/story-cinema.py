"""Exercise the cinema with real playback in four locales, including CSS fallback."""
import os
import shutil
from pathlib import Path

from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8711/vtuber-playbox/').rstrip('/') + '/'
out = Path(os.getenv('STORY_OUTPUT', '/tmp/cinema-check'))
out.mkdir(parents=True, exist_ok=True)
titles = ['睡前電影院', 'Bedtime cinema', 'おやすみシアター', '잠자리 영화관']


def exercise(browser, mobile):
    name = 'mobile' if mobile else 'desktop'
    context = browser.new_context(is_mobile=mobile, has_touch=mobile, locale='zh-TW',
                                  viewport={'width': 390 if mobile else 1280,
                                            'height': 844 if mobile else 780})
    context.set_default_timeout(60000)
    errors = []
    context.on('weberror', lambda event: errors.append(str(event.error)))
    page = context.new_page()
    click = page.tap if mobile else page.click
    page.goto(base + 'games/paper-bedtime/', wait_until='domcontentloaded')
    page.wait_for_selector('#cinemaToggle')
    for i, lang in enumerate(['zh-TW', 'en', 'ja', 'ko']):
        if page.input_value('#language') != lang:
            click('#moreOpen')
            click('#languageToggle')
            click(f'#languageMenu button[value="{lang}"]')
        if lang == 'ko':
            page.evaluate("document.querySelector('main').requestFullscreen=undefined")
        assert page.get_attribute('#cinemaToggle', 'aria-label') == titles[i]
        click('#cinemaToggle')
        page.wait_for_selector('main[data-cinema][data-play=playing]')
        page.wait_for_function("""() => document.querySelector('#subtitle').textContent &&
            Number(document.querySelector('#mouth').getAttribute('ry')) > 1""")
        assert page.evaluate("""() => {
          const bar = document.querySelector('#cinemaBar').getBoundingClientRect()
          const frame = document.querySelector('#spread').getBoundingClientRect()
          const host = document.querySelector('#host').getBoundingClientRect()
          return bar.width <= innerWidth && frame.left >= -1 && frame.right <= innerWidth + 1
            && host.top >= frame.bottom - 1 && host.bottom <= innerHeight + 1
        }""")
        if lang == 'ko':
            assert page.evaluate("!document.fullscreenElement")
        if lang == 'zh-TW':
            page.wait_for_function("getComputedStyle(document.querySelector('#cinemaBar')).opacity === '0'")
        click('#spread')
        click('#cinema-pause')
        page.wait_for_selector('main[data-cinema][data-play=paused]')
        page.screenshot(path=out/f'{name}-{lang}.jpg', quality=80)
        if lang == 'zh-TW':
            click('#cinema-lamp')
            click('#cinema-lock')
            click('#cinema-lock')
            assert page.is_hidden('#cinema-exit')
            assert page.is_visible('main[data-warm]')
            before = page.inner_text('#folio')
            page.evaluate("""() => {
                const frame = document.querySelector('#spread')
                for (const [type, x] of [['touchstart',230],['touchend',80]]) {
                  const touch = new Touch({identifier: 0, target: frame, clientX: x})
                  frame.dispatchEvent(new TouchEvent(type, {touches:[touch],changedTouches:[touch]}))
                }
            }""")
            assert page.inner_text('#folio') == before
            page.screenshot(path=out/f'{name}-lock.jpg', quality=80)
            page.click('#cinema-lock', delay=2300)
            page.wait_for_selector('#cinemaBar:not([data-locked])')
            click('#cinema-lamp')
        click('#cinema-pause')
        page.wait_for_selector('main[data-cinema][data-play=playing]')
        if i % 2:
            click('#cinema-stop')
        else:
            click('#cinema-exit')
            page.wait_for_selector('main:not([data-cinema])[data-play=playing]')
            click('#halt')
        page.wait_for_selector('main:not([data-cinema]):not([data-play])')
        page.wait_for_function('!document.fullscreenElement')
        print(name, lang, 'passed')
    if mobile:
        page.set_viewport_size({'width': 844, 'height': 390})
        click('#speak')
        page.wait_for_selector('main[data-cinema]')
        page.wait_for_function("document.querySelector('#subtitle').innerText")
        page.wait_for_function("getComputedStyle(document.querySelector('#cinemaBar')).opacity === '0'")
        page.screenshot(path=out/'landscape.jpg', quality=80)
        page.set_viewport_size({'width': 390, 'height': 844})
        page.wait_for_selector('main:not([data-cinema])[data-play=playing]')
        click('#halt')
    assert not errors, errors
    context.close()


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=shutil.which('chromium'),
                                 args=['--no-sandbox', '--disable-gpu'])
    for mobile in (True, False):
        exercise(browser, mobile)
    browser.close()
