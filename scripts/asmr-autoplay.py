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
    page.goto(sys.argv[1]+'?sound=133')
    page.wait_for_selector('#art img')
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
    browser.close()
    print('Autoplay gesture checks passed')
