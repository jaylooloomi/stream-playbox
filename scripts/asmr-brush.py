"""Measure Web Audio brush grains for matched-duration pointer gestures."""
import os
from time import monotonic
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page(viewport=dict(width=375,height=667))
    page.add_init_script("""window.grains = []
    const start = AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start = function(...args) {
      if (!this.loop) grains.push(this.playbackRate.value)
      return start.apply(this,args)
    }""")
    page.goto(os.getenv('ASMR_URL','http://127.0.0.1:5267/games/asmr/')+'?sound=76')
    page.click('#play')
    def sweep(speed):
        page.wait_for_timeout(300)
        page.evaluate('grains.length=0')
        page.mouse.move(55,235)
        page.mouse.down()
        t = monotonic()
        while (dt := monotonic()-t) < 1.6:
            page.mouse.move(55+260-abs(260-(dt*speed)%520),235)
        rates = page.evaluate('grains.slice()')
        page.wait_for_timeout(400)
        assert page.evaluate('grains.length') == len(rates)
        page.mouse.up()
        return len(rates), sum(rates)/len(rates)
    slow = sweep(55)
    fast = sweep(1050)
    print(slow,fast)
    assert fast[0] > slow[0] and fast[1] > slow[1]+.15
    browser.close()
