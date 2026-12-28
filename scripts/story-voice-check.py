import shutil,os
from playwright.sync_api import sync_playwright
base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8461/vtuber-playbox/')
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=375,height=812),has_touch=True,is_mobile=True)
 t.set_default_timeout(60000)
 errs=[]
 t.on('pageerror',lambda e:errs.append(str(e)))
 t.goto(base+'#paper',wait_until='domcontentloaded')
 t.wait_for_selector('#paper li')
 links=t.locator('#paper li a').evaluate_all('els=>els.map(e=>e.href)')
 for i,url in enumerate(links,1):
    t.goto(url,wait_until='domcontentloaded')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#subtitle').textContent.length>0 && !document.querySelector('#host').hidden")
    t.wait_for_function("Number(document.querySelector('#mouth').getAttribute('ry'))>1")
    if i==1:t.screenshot(path=os.getenv('VOICE_SCREENSHOT','/tmp/narration.jpg'))
    t.tap('#next')
    assert t.is_hidden('#host') and not t.inner_text('#subtitle')
    assert not errs,errs
    print('VOICE',i,flush=True)
 t.route('**/*.bin',lambda r:r.abort())
 t.reload()
 t.tap('#speak')
 t.wait_for_function("document.querySelector('#notice').textContent.includes('暫時')")
 assert t.is_visible('#line') and t.inner_text('#line')
 print('PASS fallback')
 b.close()
