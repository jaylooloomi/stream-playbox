"""Tap fish at their last painted positions and replay the challenge."""
import math
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    modes = [(False,'reduce'),(True,'reduce'),(False,'no-preference'),(True,'no-preference')]
    # An optional mode number (0-3) lets the four checks run side by side.
    for lite,motion in modes if len(sys.argv)<3 else [modes[int(sys.argv[2])]]:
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
              if([384,512,640].includes(this.canvas.width) && this.canvas.height===this.canvas.width && x===y && Math.abs(1.08-x)<.31){
                const matrix=this.getTransform()
                window.floorPixels=this.canvas.width
                const unit=640/this.canvas.width
                positions[Math.round((1.08-x)/.15)]=[matrix.e*unit,matrix.f*unit]
              }
              return original.call(this,x,y)
            }
        """)
        page.goto(sys.argv[1]+'?sound=106')
        page.click('#play')
        page.wait_for_function('positions.length===3')
        def point(i):
            x,y=page.evaluate('i=>positions[i]',i)
            w,h=page.viewport_size.values()
            bounds=page.locator('canvas').first.bounding_box()
            scale=min(1.55,w/h*2.22)
            u,v=(x/320-1)*scale,(1-y/320)*scale
            z=8 if lite else 8+v*math.sin(.8)
            unit=bounds['height']/(2*z*math.tan(math.radians(19)))
            return (bounds['x']+bounds['width']/2+unit*u,bounds['y']+bounds['height']/2-unit*(.73+v*(.72 if lite else math.cos(.8))))
        def paddle():
            start=point(0)
            before=page.inner_text('#hint')
            page.mouse.move(*start)
            page.mouse.down()
            page.mouse.move(187,245,steps=3)
            page.mouse.move(*start,steps=3)
            page.mouse.up()
            assert page.inner_text('#hint')==before
        paddle()
        page.mouse.click(*point(0))
        assert '找到新金環' in page.inner_text('#hint')
        paddle()
        page.mouse.click(*point(0))
        assert '這尾已有金環' in page.inner_text('#hint')
        page.click('#open')
        page.fill('#search','107')
        page.click('.pick')
        assert '輕點三尾' in page.inner_text('#hint')
        page.click('#prev')
        assert '金環 1/3 · 2 下' in page.inner_text('#hint')
        page.wait_for_timeout(300)
        page.mouse.click(*point(1))
        assert '金環 2/3 · 3 下' in page.inner_text('#hint')
        page.click('#reform')
        assert '輕點三尾' in page.inner_text('#hint')
        page.wait_for_timeout(300)
        for seq in [[0,0,1,2],[2,1,0]]:
            for i in seq:
                page.mouse.click(*point(i))
                page.wait_for_timeout(120)
            label=page.inner_text('#hint')
            print(lite,motion,label)
            assert f'三尾集齊！{len(seq)} 下 · 最佳 {len(seq)} 下' in label,label
            page.wait_for_timeout(300)
        paddle()
        assert page.evaluate('floorPixels')==384
        for w,h,size in [(960,900,512),(1440,1300,640),(375,667,384)]:
            page.set_viewport_size(dict(width=w,height=h))
            page.wait_for_function('size=>window.floorPixels===size',arg=size)
        page.set_viewport_size(dict(width=1366,height=768))
        page.click('#open')
        page.fill('#search','108')
        page.click('.pick')
        page.wait_for_selector("#art img[data-scene='108'][data-pond]")
        page.wait_for_timeout(400)
        for i in range(3):
            page.mouse.click(*point(i))
        assert '三尾集齊！3 下' in page.inner_text('#hint'),page.inner_text('#hint')
        assert not errors,errors
        browser.close()
