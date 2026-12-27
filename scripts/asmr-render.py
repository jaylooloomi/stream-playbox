"""Compare WebGL submission timing on the same host. Not a GPU completion timer."""
from playwright.sync_api import sync_playwright
import math
import statistics
import argparse

PROBE = """
window.asmrFrames=[]
let stamp
const frame=window.requestAnimationFrame.bind(window)
window.requestAnimationFrame=callback=>frame(t=>{stamp=t;callback(t)})
const gl=WebGL2RenderingContext.prototype
for (const name of ['drawElements','drawElementsInstanced','drawArrays','drawArraysInstanced']){
 const original=gl[name]
 gl[name]=function(...args){
   if(!asmrFrames.length||asmrFrames.at(-1).stamp!==stamp)
     asmrFrames.push({stamp,calls:0,now:performance.now()})
   asmrFrames.at(-1).calls++
   return original.apply(this,args)
 }
}
"""
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('url')
parser.add_argument('sounds', nargs='*', type=int)
parser.add_argument('--dpr', type=float, default=2)
args = parser.parse_args()

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':375,'height':667},device_scale_factor=args.dpr)
    page.add_init_script(PROBE)
    page.set_default_timeout(12000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    print("sound intervals median_ms p95_ms median_calls max_calls buffer msaa")
    for n in (args.sounds or [1,84,106,13,19,99]):
        page.goto(args.url+f'?sound={n}')
        page.click('#play')
        page.wait_for_timeout(800)
        page.mouse.move(188,240)
        page.mouse.down()
        page.evaluate('asmrFrames.length=0')
        for i in range(30):
            page.mouse.move(188+100*math.sin(i*.22),240+65*math.cos(i*.42))
        page.mouse.up()
        page.wait_for_function('asmrFrames.length>=16')
        asmrFrames=page.evaluate('asmrFrames.slice(1,-1)')
        dt=[b['now']-a['now'] for a,b in zip(asmrFrames,asmrFrames[1:])]
        calls=[f['calls'] for f in asmrFrames]
        buffer, aa = page.evaluate("""() => {
          const canvas = document.querySelector('canvas')
          const gl = canvas.getContext('webgl2')
          return [canvas.width+'x'+canvas.height,gl.getContextAttributes().antialias]
        }""")
        p95 = sorted(dt)[math.ceil(len(dt)*0.95)-1]
        print(n, len(dt), round(statistics.median(dt),1), round(p95,1),
              round(statistics.median(calls)), max(calls), buffer, aa, flush=True)
    assert not errors,errors
    browser.close()
