"""Finish the dust, food and massage toys. Usage: asmr-toys.py URL [mode 0-3] [shots]"""
import sys
from playwright.sync_api import sync_playwright

PAPER = (85, 86, 87)
MODES = [(False,(375,667)),(True,(375,667)),(False,(1366,768)),(True,(568,320))]

def check(pw, lite, size, shots):
    browser = pw.chromium.launch(args=['--disable-webgl' if lite else '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport=dict(width=size[0],height=size[1]))
    page.set_default_timeout(20000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('console', lambda m: errors.append(m.text) if not lite and m.type=='error' and 'THREE' in m.text else None)
    w,h = size
    hint = lambda: page.inner_text('#hint')
    def shot(name):
        if shots: page.screenshot(path=f'{shots}/{name}{int(lite)}{w}.png')
    def open_scene(n):
        page.goto(sys.argv[1]+f'?sound={n}')
        page.wait_for_function("document.querySelector('#art img')?.naturalWidth>0")
        page.wait_for_timeout(500)
    stars = 0
    def finished(word):
        nonlocal stars
        stars += 1
        page.wait_for_function('t=>document.querySelector("#hint").textContent.includes(t)',arg=word)
        assert page.inner_text('#meta').count('★')==1 and page.is_visible('#nextStar')
        # The next step must never cover another control.
        assert page.evaluate('''()=>{
          const b=document.querySelector('#nextStar').getBoundingClientRect()
          const el=document.elementFromPoint(b.x+b.width/2,b.y+b.height/2)
          return el.id==='nextStar' && [...document.querySelectorAll('button')].every(e=>{
            const r=e.getBoundingClientRect()
            return e.id==='nextStar' || !r.width || e.closest('dialog') ||
              r.right<=b.left || r.left>=b.right || r.bottom<=b.top || r.top>=b.bottom})}'''),size
        print(lite,size,hint())

    open_scene(78)
    assert '灰塵' in hint(), hint()
    y = .15
    for i in range(12):
        if '重現' in hint(): break
        page.mouse.move(4,h*y); page.mouse.down()
        page.mouse.move(w-4,h*y,steps=6); page.mouse.up()
        if i==1: shot('dust')
        y += .05
    finished('畫作重現')
    page.wait_for_timeout(1500); shot('dustdone')
    page.keyboard.press('r')
    assert '灰塵' in hint() and not page.is_visible('#nextStar')
    for k in '12345': page.keyboard.press(k)
    assert '重現' in hint(), hint()

    # Find the orb from the canvas center, then bite around it.
    open_scene(95)
    box = page.locator('canvas').first.bounding_box()
    cx,cy = box['x']+box['width']/2, box['y']+box['height']*.44
    r = box['height']*.075
    for i,(x,yy) in enumerate([(1,-1),(-1,-.6),(0,.3),(1,.7),(-1,.8),(0,-1),(0,1),(0,0),(.5,0),(-.5,0),(.3,.5),(-.3,-.5),(.4,-.4),(-.4,.4),(1.2,0),(-1.2,0),(.7,1.1),(-.7,1.1),(.7,-1),(-.7,-1)]*2):
        if '吃光了' in hint(): break
        page.mouse.click(cx+r*x,cy+r*yy)
        page.wait_for_timeout(60)
        if i==2:
            assert '還剩' in hint(), hint()
            page.wait_for_timeout(400); shot('food')
    finished('吃光了')

    open_scene(51)
    assert '紅色的結' in hint(), hint()
    page.mouse.move(cx,cy); page.mouse.down()
    page.wait_for_timeout(900); shot('knead')
    for lap in range(6):
        # Knots land at random, so rub in rows with no gaps.
        for x,yy in [(a*.55,b*.45) for b in range(-3,4) for a in (range(-3,4) if b%2 else range(3,-4,-1))]:
            if '全部揉開' in hint(): break
            page.mouse.move(cx+r*x,cy+r*yy,steps=4); page.wait_for_timeout(60)
    page.mouse.up()
    finished('全部揉開')
    page.click('#reform')
    for k in '12345':
        for _ in range(3): page.keyboard.press(k)
    assert '全部揉開' in hint(), hint()
    page.click('#open')
    assert f'{stars} / 126' in page.inner_text('#starChart'), page.inner_text('#starChart')
    page.click('#close')
    # The arrow alternates toys with orbs and always leads somewhere new.
    page.goto(sys.argv[1]); titles=set(); kinds=[]
    for _ in range(10):
        page.click('#next')
        titles.add(page.inner_text('#title')); kinds.append(page.is_visible('#nextStar') or page.evaluate("document.querySelector('#hint').textContent.match(/星環|追光|流星|挑一個/)===null"))
    assert len(titles)==10 and all(a!=b for a,b in zip(kinds,kinds[1:])), (titles,kinds)
    # Back always returns to the scene just left, even on the first step.
    page.goto(sys.argv[1]); first=page.inner_text('#title')
    page.click('#next'); page.click('#prev')
    assert page.inner_text('#title')==first
    # Paper toys must follow a drag.
    for n in PAPER:
        open_scene(n)
        page.mouse.move(cx-20,cy-20); page.mouse.down()
        page.mouse.move(cx+60,cy+60,steps=8); page.mouse.up()
        assert not errors, (n,errors)
    # Reaching a tier opens the reward card.
    page.evaluate("localStorage.asmrLit=JSON.stringify([0,1,2,3,4,5,6,7,8])")
    page.goto(sys.argv[1]+'?sound=31'); page.click('#play')
    for _ in range(9): page.keyboard.press('1')
    assert page.inner_text('#unlockName')=='月光星環'
    page.wait_for_timeout(500); shot('unlock')
    page.click('#next')
    assert not page.is_visible('#unlock')
    page.wait_for_timeout(5000); page.click('#prev'); page.wait_for_timeout(600); shot('orbit')
    # Leaving a toy must restore the ordinary orb and its ring.
    page.goto(sys.argv[1]+'?sound=94')
    page.click('#next'); page.click('#next'); page.click('#next'); page.click('#next')
    page.wait_for_timeout(400); shot('after')
    assert not errors, errors
    browser.close()

with sync_playwright() as pw:
    for lite,size in MODES if len(sys.argv)<3 else [MODES[int(sys.argv[2])]]:
        check(pw,lite,size,sys.argv[3] if len(sys.argv)>3 else None)
