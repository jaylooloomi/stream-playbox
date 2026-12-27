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
        # Reload immediately, before the deferred PNG encoder runs.
        p.goto(p.url.split('?')[0] + '?sound=131')
        p.wait_for_function("document.querySelector('#spatialStatus').textContent.includes('已恢復')")
        original = export(p)
        p.mouse.click(170,185)
        p.reload()
        p.wait_for_function("document.querySelector('#spatialStatus').textContent.includes('已恢復')")
        restored = export(p)
        assert restored.tobytes() != original.tobytes()
        p.reload()
        p.wait_for_function("document.querySelector('#spatialStatus').textContent.includes('已恢復')")
        assert export(p).tobytes() == restored.tobytes()
        assert p.is_disabled('#undoInk')
        # Hold PNG decoding across an early stroke and the normal save deadline.
        p.add_init_script('''const decode = Image.prototype.decode
        Image.prototype.decode = function() {
          if (!this.src.startsWith('data:image/png')) return decode.call(this)
          return new Promise(resolve => {
            window.finishLoad = () => resolve(decode.call(this))
          })
        }''')
        original_data = p.evaluate("sessionStorage.getItem('asmr.ink.v1')")
        p.reload()
        p.wait_for_function('!!window.finishLoad')
        assert p.is_disabled('#saveInk') and p.is_disabled('#reform')
        p.mouse.click(232,220)
        p.wait_for_timeout(650)
        assert p.evaluate("sessionStorage.getItem('asmr.ink.v1')") == original_data
        # Interrupt decoding twice, including a gesture that never got pointerup.
        p.reload()
        p.wait_for_function('!!window.finishLoad')
        assert p.evaluate("sessionStorage.getItem('asmr.ink.v1.pending')")
        p.mouse.move(160,235)
        p.mouse.down()
        p.reload()
        p.mouse.up()
        p.wait_for_function('!!window.finishLoad')
        p.evaluate('finishLoad()')
        p.wait_for_selector('#undoInk:enabled')
        both = export(p)
        p.wait_for_function("!sessionStorage.getItem('asmr.ink.v1.pending')")
        p.click('#undoInk')
        first = export(p)
        assert both.tobytes() != first.tobytes()
        assert first.tobytes() != restored.tobytes()
        p.click('#undoInk')
        assert export(p).tobytes() == restored.tobytes()
        p.click('#reform')
        assert p.evaluate("sessionStorage.getItem('asmr.ink.v1')") is None
        p.click('#undoInk')
        p.wait_for_function("sessionStorage.getItem('asmr.ink.v1') !== null")
        assert export(p).tobytes() == restored.tobytes()
        p.click('#reform')
        p.evaluate('''() => {
          const encode = HTMLCanvasElement.prototype.toBlob
          HTMLCanvasElement.prototype.toBlob = function(callback) {
            HTMLCanvasElement.prototype.toBlob = encode
            encode.call(this, blob => { window.finishDraft = () => callback(blob) })
          }
        }''')
        p.mouse.click(188,220)
        p.wait_for_function("typeof finishDraft === 'function'")
        p.click('#reform')
        p.evaluate('finishDraft()')
        p.wait_for_timeout(250)
        assert p.evaluate("sessionStorage.getItem('asmr.ink.v1')") is None
        p.evaluate('''() => {
          const save = Storage.prototype.setItem
          Storage.prototype.setItem = function(key, value) {
            if (key === 'asmr.ink.v1') throw new DOMException('full','QuotaExceededError')
            return save.call(this,key,value)
          }
        }''')
        p.mouse.click(180,210)
        p.wait_for_function("document.querySelector('#spatialStatus').textContent.includes('暫存失敗')")
        first = export(p)
        p.mouse.click(225,223)
        assert export(p).tobytes() != first.tobytes()
        assert not errors, errors
        print(flag, 'five pens passed')
        browser.close()
