"""Check pen symmetries and transparent art exports with and without WebGL."""
import math
import os
from PIL import Image
from playwright.sync_api import sync_playwright


def export(page):
    with page.expect_download() as pending:
        page.click('#saveInk')
    with Image.open(pending.value.path()) as picture:
        assert picture.size == (768, 768)
        assert picture.getpixel((0, 0))[3] == 0
        return picture.convert('RGB')


with sync_playwright() as pw:
    for flag in ['--enable-unsafe-swiftshader', '--disable-webgl']:
        browser = pw.chromium.launch(args=[flag])
        p = browser.new_page(viewport=dict(width=375, height=667))
        errors = []
        p.on('pageerror', lambda e: errors.append(str(e)))
        p.set_default_timeout(6000)
        p.goto(os.getenv('ASMR_URL', 'http://127.0.0.1:5267/games/asmr/'))
        for name, copies in [('鉛筆寫字',1), ('鋼筆書寫',2), ('畫畫上色',3), ('畫筆掃鏡',4), ('對稱排列',6)]:
            p.click('#open')
            p.fill('#search',name)
            p.click('.pick')
            p.mouse.move(228,220)
            p.mouse.down()
            p.mouse.move(300,220,steps=5)
            p.mouse.up()
            art = export(p)
            def bright(im, n):
                angle = n * math.tau / copies
                for radius in [128, 148, 168]:
                    x = round(384 + radius * math.cos(angle))
                    y = round(384 + radius * math.sin(angle))
                    if sum(im.getpixel((x,y))) < 510:
                        return False
                return True
            assert all(bright(art,n) for n in range(copies)), name
            p.click('#reform')
            clear = export(p)
            assert not all(bright(clear,n) for n in range(copies)), name
        p.click('#undoInk')
        assert export(p).tobytes() == art.tobytes()
        p.keyboard.press('Control+Shift+z')
        assert export(p).tobytes() == clear.tobytes()
        p.keyboard.press('Control+z')
        p.click('#open')
        p.fill('#search','鉛筆寫字')
        p.click('.pick')
        assert export(p).tobytes() == art.tobytes()
        p.mouse.click(151,180)
        assert p.is_disabled('#redoInk')
        layered = export(p)
        assert layered.tobytes() != art.tobytes()
        p.click('#quiz')
        assert not p.is_visible('#saveInk')
        p.click('#quiz')
        assert export(p).tobytes() == layered.tobytes()
        p.click('#undoInk')
        assert export(p).tobytes() == art.tobytes()
        for i in range(7):
            p.mouse.click(135+i*10,200)
        for i in range(5):
            p.click('#undoInk')
        assert p.is_disabled('#undoInk')
        for i in range(5):
            p.click('#redoInk')
        assert p.is_disabled('#redoInk')
        assert not errors, errors
        print(flag, 'five pens passed')
        browser.close()
