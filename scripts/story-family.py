"""Round trip the local reading profile and check isolation and offline shell."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import os, json, shutil

base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8737/vtuber-playbox/').rstrip('/')+'/'
out=Path(os.getenv('STORY_OUTPUT','/workspace/family-check'))
out.mkdir(exist_ok=True,parents=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for w in (390,1280):
        c=browser.new_context(is_mobile=w==390,has_touch=w==390,locale='zh-TW',viewport={'width':w,'height':844})
        p=c.new_page()
        p.set_default_timeout(90000)
        p.goto(base+'games/paper-bedtime/',wait_until='domcontentloaded')
        p.click('#moreOpen')
        p.wait_for_selector('#familyReading',state='attached')
        assert p.locator('link[rel=manifest]').count()==1
        for lang in ['zh-TW','en','ja','ko']:
            p.click('#tab-read')
            if p.input_value('#language')!=lang:
                p.click('#languageToggle')
                p.click('#languageMenu button[value='+lang+']')
                p.click('#moreOpen')
            p.click('#tab-family')
            assert p.evaluate("document.documentElement.scrollWidth<=innerWidth")
            p.locator('#familyReading').screenshot(path=out/f'{w}-{lang}.png')
        p.click('#moreSheet .sheetClose')
        p.click('#favoriteStory')
        p.click('#next')
        p.click('#moreOpen')
        p.click('#tab-family')
        with p.expect_download() as dl:
            p.click('#saveFamily')
        data=dl.value.path().read_bytes()
        assert json.loads(data)['items']['paper.reader.v1.1']['page']==1
        with p.expect_navigation(wait_until='domcontentloaded'):
            p.click('.profiles button:nth-child(2)')
        p.wait_for_selector('#favoriteStory[aria-pressed=false]')
        assert p.inner_text('#folio span:first-child')=='1'
        p.click('#moreOpen')
        p.click('#tab-family')
        p.set_input_files('#familyReading input',{'name':'invalid.json','mimeType':'application/json','buffer':b'{}'})
        p.wait_for_selector('#familyReading [role=status]:not(:empty)')
        p.once('dialog',lambda dialog:dialog.accept())
        with p.expect_navigation(wait_until='domcontentloaded'):
            p.set_input_files('#familyReading input',{'name':'restore.json','mimeType':'application/json','buffer':data})
        p.wait_for_selector('#favoriteStory[aria-pressed=true]')
        assert p.inner_text('#folio span:first-child')=='2'
        assert p.evaluate("localStorage.getItem('paper.activeReader')")=='2'
        print(w,'profile restore and isolation OK')
        p.click('#moreOpen')
        p.click('#tab-offline')
        p.click('#saveSelected')
        p.wait_for_selector('#offlineBook[data-state=ready]',timeout=180000)
        p.close()
        c.set_offline(True)
        p=c.new_page()
        assert p.goto(base+'#paper',wait_until='domcontentloaded').from_service_worker
        p.wait_for_selector('#paper li:visible')
        p.click('#paper li:visible a')
        p.click('#moreOpen')
        p.click('#tab-offline')
        p.wait_for_selector('#offlineBook[data-state=ready]')
        assert p.evaluate("fetch(document.querySelector('link[rel=manifest]').href).then(r=>r.json()).then(d=>d.display==='standalone')")
        print(w,'offline shelf and manifest OK')
        c.close()
    browser.close()
