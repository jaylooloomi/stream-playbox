"""Run against a Vite ASMR URL. Shorten only the 20s autoplay and its prefetch."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':900,'height':600}, has_touch=True)
    page.set_default_timeout(5000)
    page.add_init_script("""
      const later=window.setTimeout
      window.setTimeout=(f,ms,...args)=>later(f,ms===20000?1500:ms===16000?1200:ms,...args)
    """)
    cdp = page.context.new_cdp_session(page)
    def touch(event, ids):
        cdp.send('Input.dispatchTouchEvent', {
            'type': event,
            'touchPoints': [dict(x=400+id*50,y=226,id=id) for id in ids]
        })
    def start(number):
        page.goto(sys.argv[1]+'?sound='+str(number))
        page.click('#auto')
        return page.inner_text('#title')
    def unchanged(title):
        page.wait_for_timeout(1750)
        assert page.inner_text('#title') == title, title
    def resumed(title):
        page.wait_for_timeout(500)
        assert page.inner_text('#title') == title
        page.wait_for_function("t=>document.querySelector('#title').textContent!==t",arg=title)

    title = start(98)
    touch('touchStart',[0,1])
    unchanged(title)
    touch('touchEnd',[1])
    unchanged(title)
    touch('touchEnd',[])
    resumed(title)

    title = start(99)
    touch('touchStart',[0])
    unchanged(title)
    touch('touchCancel',[])
    resumed(title)

    title = start(132)
    page.keyboard.down('1')
    unchanged(title)
    page.keyboard.up('1')
    resumed(title)

    title = start(66)
    page.wait_for_timeout(900)
    page.keyboard.press('2')
    resumed(title)
    # A captured mouse must not paint on the next canvas after keyboard navigation.
    page.goto(sys.argv[1]+'?sound=134')
    page.wait_for_selector('#art img')
    page.keyboard.press('ArrowLeft')
    assert page.inner_text('#meta').split('✦')[1].strip().startswith('133')
    page.mouse.move(660,210)
    page.mouse.down()
    page.mouse.move(675,215,steps=4)
    page.keyboard.press('ArrowRight')
    assert page.inner_text('#title') == '鉛筆寫字'
    page.wait_for_timeout(350)
    page.mouse.move(720,210,steps=6)
    page.mouse.up()
    assert page.locator('#undoInk').is_disabled()
    page.mouse.click(675,210)
    assert page.locator('#undoInk').is_enabled()
    page.goto(sys.argv[1]+'?sound=98')
    page.wait_for_selector('#title')
    trail=[page.inner_text('#title')]
    for _ in range(4):
        page.click('#shuffle')
        trail.append(page.inner_text('#title'))
    page.click('#open')
    page.locator('.choice button:nth-child(2)').first.click()
    page.click('#close')
    page.click('#quiz')
    page.click('#quiz')
    for expected in reversed(trail[:-1]):
        assert expected in page.get_attribute('#prev','aria-label')
        page.click('#prev')
        assert page.inner_text('#title')==expected
    for expected in trail[1:]:
        assert expected in page.get_attribute('#next','aria-label')
        page.click('#next')
        assert page.inner_text('#title')==expected
    page.click('#prev')
    page.click('#shuffle')
    assert page.get_attribute('#next','aria-label')=='下一個'
    page.goto(sys.argv[1]+'?sound=98')
    page.click('#tune')
    page.click('#queueTab')
    page.check('#favorites')
    assert '愛心' in page.inner_text('#queueHelp')
    page.click('#done')
    page.click('#star')
    page.click('#auto')
    assert page.inner_text('#auto')=='單曲循環'
    previous_hint=page.inner_text('#hint')
    unchanged('史萊姆')
    assert page.inner_text('#hint')==previous_hint
    page.click('#open')
    page.fill('#search','099')
    page.locator('.choice button').nth(2).click()
    page.click('#close')
    page.wait_for_function("document.querySelector('#title').textContent==='動力沙'")
    assert page.inner_text('#auto')=='每 20 秒'
    assert '史萊姆' in page.get_attribute('#prev','aria-label')
    page.click('#star')
    page.wait_for_function("document.querySelector('#title').textContent==='史萊姆'")
    assert page.inner_text('#auto')=='單曲循環'
    browser.close()
    print('Autoplay gesture checks passed')
