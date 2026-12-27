"""Check the stream view, quiz feedback and starters. Usage: asmr-stream.py URL [mode 0-1] [shots]"""
import sys
from playwright.sync_api import sync_playwright

SIZES = [(1366,768),(320,568)]

def check(pw, size, shots):
    browser = pw.chromium.launch(args=['--disable-webgl' if size[0]<600 else '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=size[0],height=size[1]))
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    def shot(name):
        if shots: page.screenshot(path=f'{shots}/{name}{size[0]}.png')
    def inside(selector):
        assert page.evaluate('''s=>[...document.querySelectorAll(s)].every(e=>{
          const r=e.getBoundingClientRect()
          return r.width && r.left>=0 && r.right<=innerWidth && r.top>=0 && r.bottom<=innerHeight})''',selector), selector
    page.goto(sys.argv[1])
    inside('#starters button')
    page.wait_for_timeout(1200)
    shot('open')
    page.locator('.starter',has_text='壓泡泡').click()
    assert page.inner_text('#title')=='泡泡玩具'
    page.click('#clean')
    page.keyboard.press('3')
    assert '1/19' in page.inner_text('#hint') and page.is_visible('#hint')
    assert not page.is_visible('footer') and not page.is_visible('header')
    page.keyboard.press('h')
    assert not page.is_visible('#title')
    page.keyboard.press('h')
    assert page.is_visible('footer')
    page.click('#quiz')
    page.click('#vote')
    page.keyboard.press('h')
    page.wait_for_function("!document.querySelector('#choices button').disabled")
    page.wait_for_function("+document.querySelector('#clock').textContent<=14")
    inside('#clock, #title, #choices button')
    shot('streamquiz')
    seen = set()
    for i in range(5):
        page.wait_for_function("!document.querySelector('#choices button').disabled")
        picked = page.locator('#choices button').nth(i%3).inner_text()
        page.locator('#choices button').nth(i%3).click()
        kind = page.evaluate("['right','wrong'].filter(c=>document.body.classList.contains(c)).join()")
        assert kind in ('right','wrong')
        if kind=='wrong': assert picked in page.inner_text('#hint') and '正解是' in page.inner_text('#hint')
        page.wait_for_timeout(700)
        if kind not in seen: shot(kind)
        seen.add(kind)
        page.click('#advance')
    assert all(t.strip() for t in page.locator('#recap small').all_inner_texts())
    inside('#recap button')
    shot('recap')
    page.keyboard.press('Escape')
    page.click('#quiz')
    assert not page.evaluate("document.body.matches('.right,.wrong')")
    page.goto(sys.argv[1]+'?sound=18')
    page.click('#play')
    page.wait_for_timeout(5000)
    w,h = size
    page.mouse.move(w*.3,h*.3); page.mouse.down()
    page.mouse.move(w*.7,h*.45,steps=10); page.mouse.up()
    page.wait_for_timeout(200)
    shot('rain')
    assert not errors, errors
    browser.close()
    print(size,'passed',seen)

with sync_playwright() as pw:
    for size in SIZES if len(sys.argv)<3 else [SIZES[int(sys.argv[2])]]:
        check(pw,size,sys.argv[3] if len(sys.argv)>3 else None)
