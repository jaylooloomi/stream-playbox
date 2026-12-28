"""Play the tray by dragging and pressing rows across consecutive flips."""
import math
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    for flag in ['--enable-unsafe-swiftshader','--disable-webgl']:
        browser=pw.chromium.launch(args=[flag])
        page=browser.new_page(viewport={'width':375,'height':667})
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.set_default_timeout(6000)
        for sound in [84,101]:
            page.goto(sys.argv[1]+f'?sound={sound}')
            page.wait_for_selector('#hint')
            page.wait_for_timeout(700)
            for n in '12345':
                page.keyboard.press('Shift+'+n)
            assert '上一局' in page.inner_text('#hint')
            assert '5 筆全消' in page.inner_text('#hint'),page.inner_text('#hint')
            page.wait_for_timeout(1400)
            unit=667/(16*math.tan(math.radians(19)))
            for row in range(5):
                y=667/2-unit*(.76+(2-row)*.345*1.16)
                span=unit*(4-abs(2-row))*.199*1.16
                for sign in [-1,1]:
                    page.mouse.move(375/2+sign*(-1)**row*span,y)
                    if row==0 and sign==-1:
                        page.mouse.down()
                        assert '1/19' in page.inner_text('#hint')
            page.mouse.up()
            assert '一筆全消' in page.inner_text('#hint'),page.inner_text('#hint')
            page.wait_for_timeout(1300)
            for n in '1112222333334444555':
                page.keyboard.press(n)
            result=page.inner_text('#hint')
            assert '19 筆全消' in result and '最佳 1 筆' in result,result
            print(flag,sound,result,flush=True)
        assert not errors,errors
        browser.close()
