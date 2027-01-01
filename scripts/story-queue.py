"""Two downloaded books, one play gesture, 40 consecutive pages and a sleep timer."""
import os
import shutil
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv('PLAYBOX_URL','http://127.0.0.1:8711/vtuber-playbox/').rstrip('/')+'/'
output=Path(os.getenv('STORY_OUTPUT','/tmp/queue-check'))
output.mkdir(parents=True,exist_ok=True)
mobile=os.getenv('STORY_MOBILE','1')=='1'
device='phone' if mobile else 'desktop'
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    ctx=browser.new_context(is_mobile=mobile,has_touch=mobile,locale='zh-TW',
                            viewport={'width':390 if mobile else 1280,'height':844 if mobile else 900})
    ctx.set_default_timeout(90000)
    errors=[]
    ctx.on('weberror',lambda e:errors.append(str(e.error)))
    page=ctx.new_page()
    for book in ['bedtime','adventure']:
        page.goto(base+'games/paper-'+book+'/',wait_until='domcontentloaded')
        page.click('#moreOpen')
        page.click('#tab-offline')
        page.click('#saveSelected')
        page.wait_for_selector('#offlineBook[data-state=ready]',timeout=180000)
        print('Downloaded',book)
    page.close()
    ctx.set_offline(True)
    page=ctx.new_page()
    assert page.goto(base+'games/paper-bedtime/',wait_until='domcontentloaded').from_service_worker
    click=page.tap if mobile else page.click
    page.wait_for_selector('#moreOpen')
    for code in ['en','ja','ko','zh-TW']:
        click('#moreOpen')
        click('#languageToggle')
        click('#languageMenu button[value="'+code+'"]')
        click('#moreOpen')
        click('#tab-queue')
        assert page.locator('#nightQueue .volumes button').count()==20
        assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
        page.locator('#nightQueue').scroll_into_view_if_needed()
        page.screenshot(path=output/f'{device}-{code}.jpg')
        click('#moreSheet .sheetClose')
    click('#sleepTimer')
    click('[data-minutes="30"]')
    click('#moreOpen')
    click('#tab-queue')
    click('#voiceRate button[value="1.25"]')
    click('#nightQueue .volumes button:nth-child(1)')
    click('#nightQueue .volumes button:nth-child(2)')
    page.evaluate("""()=>{
        window.seen=[];
        setInterval(()=>{
          const id=document.querySelector('.paper-stage')?.dataset.scene;
          if(!seen.includes(id) && +document.querySelector('#mouth').getAttribute('ry')>1 &&
            document.querySelector('#subtitle').textContent) seen.push(id);
        },120)
    }""")
    click('#nightQueue footer button:last-child')
    page.wait_for_function('window.seen.length>0')
    print('First page',page.evaluate('seen'))
    click('#cinemaToggle')
    page.wait_for_selector('main[data-cinema]')
    page.wait_for_url('**/paper-adventure/',timeout=650000)
    page.wait_for_function("window.seen.includes('2-1')",timeout=120000)
    assert page.locator('main[data-cinema]').count()
    assert page.get_attribute('#voiceRate [aria-pressed=true]','value')=='1.25'
    assert ':' in page.text_content('#sleepTimer')
    print('Continued',page.evaluate('seen'))
    page.screenshot(path=output/f'{device}-continued.jpg')
    page.wait_for_function("!document.querySelector('main').dataset.play",timeout=650000)
    assert page.evaluate('seen')==[f'{b}-{n}' for b in [1,2] for n in range(1,21)]
    assert page.inner_text('#notice')=='故事說完了，晚安。'
    assert not errors,errors
    print('Finished',page.evaluate('seen'))
    browser.close()
