"""Tap fish at their last painted positions and replay the challenge."""
import math
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    for lite,motion in [(False,'reduce'),(True,'reduce'),(False,'no-preference'),(True,'no-preference')]:
        browser = pw.chromium.launch(args=['--disable-webgl' if lite else '--enable-unsafe-swiftshader'])
        page = browser.new_page(viewport={'width':375,'height':667}, reduced_motion=motion)
        page.set_default_timeout(6000)
        errors = []
        page.on('pageerror',lambda err: errors.append(str(err)))
        page.add_init_script("""

            window.positions=[]
            const ctx=CanvasRenderingContext2D.prototype
            const original=ctx.scale
            ctx.scale=function(x,y){
              if(this.canvas.width===640 && this.canvas.height===640 && x===y){
                const matrix=this.getTransform()
                positions[Math.round((1.08-x)/.15)]=[matrix.e,matrix.f]
              }
              return original.call(this,x,y)
            }
        """)
        page.goto(sys.argv[1]+'?sound=106')
        page.click('#play')
        page.wait_for_function('positions.length===3')
        def point(i):
            x,y=page.evaluate('i=>positions[i]',i)
            scale=375/667*2.22
            u,v=(x/320-1)*scale,(1-y/320)*scale
            z=8 if lite else 8+v*math.sin(.8)
            unit=667/(2*z*math.tan(math.radians(19)))
            return (187.5+unit*u,333.5-unit*(.73+v*(.72 if lite else math.cos(.8))))
        for seq in [[0,0,1,2],[2,1,0]]:
            for i in seq:
                page.mouse.click(*point(i))
                page.wait_for_timeout(120)
            label=page.inner_text('#hint')
            print(lite,motion,label)
            assert f'三尾集齊！{len(seq)} 下 · 最佳 {len(seq)} 下' in label,label
            page.wait_for_timeout(300)
        assert not errors,errors
        browser.close()
