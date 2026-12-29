"""Mobile reader regression against a built Pages site."""
from pathlib import Path
import os,shutil
from playwright.sync_api import sync_playwright

url=os.getenv('PLAYBOX_URL','http://127.0.0.1:8461/vtuber-playbox/')
out=Path(os.getenv('STORY_OUTPUT','/tmp/story-shots'))
out.mkdir(exist_ok=True)
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    t=b.new_page(viewport={'width':375,'height':812},has_touch=True,is_mobile=True,locale='ja-JP')
    t.set_default_timeout(90000)
    errors=[]
    t.on('pageerror',lambda e: errors.append(str(e)))
    t.route('https://fonts.*/**',lambda r:r.abort())
    t.goto(url+'#paper',wait_until='domcontentloaded')
    t.wait_for_selector('#paper li')
    links=t.locator('#paper li a').evaluate_all('els=>els.map(e=>e.href)')
    assert len(set(links))==20
    for width in [375,1280]:
        t.set_viewport_size(dict(width=width,height=812))
        rects=[]
        seen_copy=set()
        for i in range(4):
            t.evaluate('document.fonts.ready')
            copy=t.locator('#paper li h3, #paper li p').all_text_contents()
            assert len(set(copy))==40 and not seen_copy.intersection(copy)
            seen_copy.update(copy)
            assert t.locator('.paper-banner b:visible svg').count()==1
            rects.append(t.evaluate("""()=>{let r=document.querySelector('.paper-banner').getBoundingClientRect();return [...document.querySelectorAll('.paper-banner b,.paper-banner svg,.paper-groups button,#paper li button')].filter(e=>e.offsetWidth).map(e=>{let a=e.getBoundingClientRect();return [a.x-r.x,a.y-r.y,a.width,a.height]})}"""))
            t.evaluate("document.querySelector('#portal-lang-btn').click()")
        print(width,rects,flush=True)
        assert all(r==rects[0] for r in rects)
    t.set_viewport_size(dict(width=375,height=812))
    for group in range(1,5):
        t.locator('.paper-groups button').nth(group).tap()
        assert t.locator('#paper li:visible').count()==5
    for i,href in enumerate(links,1):
        t.goto(href,wait_until='domcontentloaded')
        t.wait_for_selector('#plate')
        seen=set()
        for page in range(20):
            t.evaluate("document.querySelector('#plate').decode()")
            assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
            line=t.inner_text('#line')
            assert line and line not in seen
            seen.add(line)
            if page==1:
                t.screenshot(path=out/f'{i:02}.jpg',quality=88)
                t.reload(wait_until='domcontentloaded')
                assert t.inner_text('#line')==line
            if '再讀' in t.get_attribute('#next','aria-label'):break
            t.tap('#next')
        assert len(seen)==20
        t.tap('#prev')
        assert t.inner_text('#line') in seen
        t.tap('#next')
        t.tap('#next')
        assert t.inner_text('#folio').startswith('1 /')
        if i==1:
            t.tap('summary')
            t.fill('[name=child]','小晴')
            t.tap('fieldset label:nth-of-type(2)')
            t.locator('form').scroll_into_view_if_needed()
            t.screenshot(path=out/'custom.jpg',quality=92)
            t.tap('[type=submit]')
            assert all(s in t.inner_text('#guide') for s in ['小晴','小熊'])
            t.tap('summary')
            t.tap('#forget')
        assert not errors,errors
        print('PASS',i,len(seen),t.title(),flush=True)
    b.close()
