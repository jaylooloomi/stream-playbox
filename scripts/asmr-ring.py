"""Trace the star ring in real browsers. Usage: asmr-ring.py URL [mode 0-3] [shots dir]"""
import sys
from playwright.sync_api import sync_playwright

MODES = [(False,(375,667)),(True,(375,667)),(False,(1280,720)),(True,(568,320))]

def check(pw, lite, size, shots):
    browser = pw.chromium.launch(args=['--disable-webgl' if lite else '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=size[0],height=size[1]), reduced_motion='reduce')
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(sys.argv[1]+'?sound=31')
    page.click('#play')
    hint = lambda: page.inner_text('#hint')
    assert hint().startswith('滑過星環'), hint()
    # Sweep the orb in tight rows, as a player exploring without instructions.
    w,h = size
    # Landscape phones shift the canvas beside the title.
    box = page.locator('canvas').first.bounding_box()
    cx = box['x']+box['width']/2
    def sweep():
        page.mouse.move(cx-h*.24,h*.2)
        page.mouse.down()
        for k in range(13):
            y = h*(.2+k*.035)
            for x in ([-.24,.24] if k%2==0 else [.24,-.24]):
                page.mouse.move(cx+h*x,y,steps=2)
            if '共鳴' in hint(): break
        page.mouse.up()
    sweep()
    print(lite,size,hint())
    if shots: page.screenshot(path=f'{shots}/ring{int(lite)}{w}.png')
    assert '一筆共鳴' in hint() and '星圖 1 /' in hint(), hint()
    assert page.inner_text('#meta').count('★')==1
    for n in range(1,10):
        page.keyboard.press('1')
        if n<9: assert f'星環 {n} / 9' in hint(), hint()
    assert '9 筆' in hint() and '最佳 1 筆' in hint(), hint()
    assert page.inner_text('#meta').count('★')==1
    # Chase scenes take one star at a time, so exploring needs several passes.
    page.goto(sys.argv[1]+'?sound=29')
    page.click('#play')
    assert hint().startswith('追光'), hint()
    sweep()
    assert '共鳴' not in hint() and '星環' in hint(), hint()
    for _ in range(9):
        if '共鳴' in hint(): break
        sweep()
    print('chase', hint())
    assert '共鳴' in hint(), hint()
    if shots: page.screenshot(path=f'{shots}/chase{int(lite)}{w}.png')
    before = page.inner_text('#title')
    page.click('#nextStar')
    assert page.inner_text('#title')!=before and not page.is_visible('#nextStar')
    # The brush scene has its own drag path and must share the same goal.
    page.goto(sys.argv[1]+'?sound=76')
    page.click('#play')
    sweep()
    assert '星圖 3 /' in hint(), hint()
    page.click('#open')
    chart = page.locator('#starChart')
    assert '3 / ' in chart.inner_text(), chart.inner_text()
    if shots: page.screenshot(path=f'{shots}/chart{int(lite)}{w}.png')
    chart.click()
    assert '★' not in page.inner_text('#meta')
    page.reload()
    page.click('#open')
    assert '3 / ' in chart.inner_text()
    page.click('#close')
    page.click('#quiz')
    assert '★' not in page.inner_text('#meta')
    assert not errors, errors
    browser.close()

with sync_playwright() as pw:
    chosen = MODES if len(sys.argv)<3 else [MODES[int(sys.argv[2])]]
    for lite,size in chosen: check(pw,lite,size,sys.argv[3] if len(sys.argv)>3 else None)
