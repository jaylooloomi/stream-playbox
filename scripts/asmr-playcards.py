"""Capture the sandbox shortcuts from the running Three.js game."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import sys

dest = Path('games/asmr/playcards')
dest.mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width':375,'height':667})
    page.set_default_timeout(8000)
    for n,y in [(106,233),(13,245),(84,224),(99,230),(66,240),(19,200),(98,252),(132,310),(86,278),(136,218),(78,200),(95,262),(51,245)]:
        if len(sys.argv)>2 and str(n) not in sys.argv[2:]:
            continue
        page.goto(sys.argv[1]+f'?sound={n}')
        page.wait_for_function("document.querySelector('#art img')?.naturalWidth>0")
        page.wait_for_timeout(850)
        if n==136:
            import math
            for i in range(51):
                a=i*math.pi/25
                r=72*math.cos(3*a)
                page.mouse.move(187+r*math.cos(a),218+r*math.sin(a))
                if i==0: page.mouse.down()
            page.mouse.up()
        if n==84:
            page.keyboard.press('3')
            page.keyboard.press('3')
        if n==78:
            page.mouse.move(40,170); page.mouse.down()
            page.mouse.move(230,225,steps=12); page.mouse.up()
        if n==95:
            for x,dy in [(222,-22),(170,20)]: page.mouse.click(x,y+dy)
        if n==99:
            page.keyboard.press('2')
        page.wait_for_timeout(350)
        page.screenshot(path=dest/f'{n}.jpg',quality=90,
                        clip={'x':67,'y':y-62,'width':240,'height':124})
    browser.close()
