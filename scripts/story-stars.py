"""Run against a built Playbox using mouse and touch, including animation checks."""
import os
from pathlib import Path
from shutil import which
from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL', 'http://127.0.0.1:8569/vtuber-playbox/')
out = Path(os.getenv('STAR_SHOTS', '/tmp/star-shots'))
out.mkdir(exist_ok=True)
with sync_playwright() as w:
    browser = w.chromium.launch(executable_path=which('chromium'), args=['--no-sandbox'])
    for mobile, width in [(False, 1440), (True, 390)]:
        tab = browser.new_page(viewport=dict(width=width, height=844 if mobile else 960),
                               has_touch=mobile, is_mobile=mobile, locale='zh-TW')
        errors = []
        tab.on('pageerror', lambda e: errors.append(str(e)))
        tab.route('https://fonts.*/**', lambda r: r.abort())
        press = tab.tap if mobile else tab.click
        for folder in sorted(Path('games').glob('paper-*')):
            tab.goto(base + str(folder) + '/', wait_until='domcontentloaded')
            tab.wait_for_selector('#next .comet')
            tab.evaluate('document.fonts.ready')
            tab.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
            tab.wait_for_timeout(600)
            assert tab.is_visible('.filigree') and tab.is_disabled('#prev')
            assert tab.evaluate("""async () => {
                const btn = document.querySelector('#next .comet');
                const image = new Image();
                image.src = getComputedStyle(btn).backgroundImage.slice(5,-2);
                await image.decode();
                return document.documentElement.scrollWidth <= innerWidth &&
                  btn.getAnimations({subtree:true}).some(a=>a.animationName==='glimmer' && a.playState==='running')
            }""")
            tab.screenshot(path=out/f'{width}-{folder.name}.jpg', full_page=True)
            tab.evaluate("""() => {
                window.trails = [];
                document.addEventListener('click', event => {
                    const button = event.target.closest('.turn button');
                    if (button && button.querySelector('.meteor').getAnimations()
                        .some(a => a.playState === 'running' && a.effect.getKeyframes().length === 4))
                        trails.push(button.id);
                });
            }""")
            for control, page in [('next',1), ('prev',0)]:
                press('#'+control)
                assert tab.inner_text('#folio').startswith(str(page+1)+' /')
                assert tab.evaluate('trails.at(-1)') == control
                tab.wait_for_timeout(680)
            assert not errors, errors
            print(width, folder.name, 'PASS', flush=True)
        tab.close()
    browser.close()
