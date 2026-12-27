"""Check the orientation, repeat and release behavior of packaging gestures."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p = browser.new_page(viewport=dict(width=375, height=667))
    p.set_default_timeout(5000)
    p.add_init_script("""window.hits=0
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop) hits++
      return start.apply(this,args)
    }""")
    p.goto(os.getenv('ASMR_URL','http://127.0.0.1:5267/games/asmr/'))
    def sweep(horizontal):
        p.evaluate('hits=0')
        p.mouse.move(65,95)
        p.mouse.down()
        for i in range(1,7):
            p.mouse.move(65+40*i if horizontal else 65,95 if horizontal else 95+40*i)
            p.wait_for_timeout(85)
        before = p.evaluate('hits')
        p.wait_for_timeout(250)
        p.mouse.up()
        assert p.evaluate('hits') == before
        return before
    for number in (85,86,87):
        p.click('#open')
        p.fill('#search',str(number).zfill(3))
        p.click('.pick')
        h,v = sweep(True),sweep(False)
        print(number,h,v)
        if number == 86:
            assert (h,v)==(1,0) and sweep(True)==1
        elif number == 85:
            assert h>=4 and v==0
        else:
            assert h==0 and v>=4
    browser.close()
