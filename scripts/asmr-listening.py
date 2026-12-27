"""Exercise the optional five-sound listening check without submitting feedback."""
import csv
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    for flag in ['--enable-unsafe-swiftshader','--disable-webgl']:
        browser = pw.chromium.launch(args=[flag])
        page = browser.new_page(viewport={'width':320,'height':568})
        errors=[]
        page.on('pageerror',lambda e: errors.append(str(e)))
        page.on('request',lambda r: errors.append(r.method) if r.method!='GET' else None)
        page.set_default_timeout(6000)
        page.goto(sys.argv[1]+'?mix=106-78,21-42,24-20')
        page.click('#play')
        page.click('#tune')
        page.click('#blindTab')
        assert page.inner_text('#play')=='▶'
        page.context.grant_permissions(['clipboard-read','clipboard-write'])
        page.click('#copyBlind')
        page.wait_for_function("document.querySelector('#blindCode').textContent.startsWith('已複製')")
        url=page.evaluate('navigator.clipboard.readText()')
        assert url.startswith(sys.argv[1]+'?listen=') and url.split('=')[-1].isdigit()
        page.click('#beginBlind')
        choices=[]
        assert page.eval_on_selector('#settings','e=>e.scrollWidth<=e.clientWidth')
        page.click('#blindNext')
        assert '1 / 5' in page.inner_text('#blindProgress')
        page.click('#blindPlay')
        paused = page.inner_text('#blindTime')
        page.wait_for_timeout(1100)
        assert page.inner_text('#blindTime')==paused
        page.click('#blindPlay')
        for i in range(5):
            choices.append(page.inner_text('#blindOptions'))
            assert not page.is_visible('#blindResults')
            page.locator('#blindOptions input').nth(3 if i==0 else i%3).check()
            page.check(['#harsh','#seam','#again'][i%3])
            page.click('#blindNext')
        assert page.locator('#blindList li').count()==5
        with page.expect_download() as download:
            page.click('#saveBlind')
        with download.value.path().open(encoding='utf-8-sig') as f:
            rows=list(csv.DictReader(f))
        assert len(rows)==5 and len(set(r['底音'] for r in rows))==5
        assert rows[0]['作答']=='不確定' and rows[0]['重播次數']=='1'
        for i,r in enumerate(rows):
            assert r[['刺耳','聽見接點','想再聽'][i%3]]=='1'
            assert sum(int(r[k]) for k in ['刺耳','聽見接點','想再聽'])==1
        page.click('#retryBlind')
        page.keyboard.press('Escape')
        page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ'")
        page.click('#tune')
        assert page.locator('#tracks input').evaluate_all('els=>els.map(e=>e.valueAsNumber)')==[78,42,20]
        page.goto(url)
        page.wait_for_selector('#beginBlind')
        assert page.inner_text('#play')=='▶'
        page.click('#beginBlind')
        for labels in choices:
            assert page.inner_text('#blindOptions')==labels
            page.locator('#blindOptions input').first.check()
            page.click('#blindNext')
        for i,r in enumerate(rows):
            assert page.locator('#blindList li').nth(i).inner_text().startswith(r['正解']+' ·')
        assert not errors,errors
        browser.close()
        print(flag,'passed')
