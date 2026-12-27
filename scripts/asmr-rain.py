import sys
from playwright.sync_api import sync_playwright
with sync_playwright() as p:
 for i,flag in enumerate(['--enable-unsafe-swiftshader','--disable-webgl']):
  b=p.chromium.launch(args=[flag])
  page=b.new_page(viewport={'width':375,'height':667})
  errors=[]
  page.on('pageerror',lambda e: errors.append(str(e)))
  page.on('console',lambda m:errors.append(m.text[:300]) if m.type=='error' and not i else None)
  page.add_init_script('''window.wipes=0
  const stroke=CanvasRenderingContext2D.prototype.stroke
  CanvasRenderingContext2D.prototype.stroke=function(...args){
    if(this.globalCompositeOperation==='destination-out' && this.lineWidth>20){wipes++; window.mask=this.canvas}
    return stroke.apply(this,args)
  }''')
  page.goto(sys.argv[1]+'?sound=19')
  page.wait_for_timeout(900)
  page.mouse.move(187,210)
  page.mouse.down()
  for x,y in [(155,170),(110,164),(74,200),(83,255),(187,349),(292,255),(300,200),(264,164),(220,170),(187,210)]:
   page.mouse.move(x,y)
  page.mouse.up()
  page.wait_for_timeout(400)
  assert page.evaluate('wipes')>=10
  page.set_viewport_size(dict(width=667,height=375))
  page.wait_for_timeout(400)
  assert page.query_selector('body.rain')
  def alpha(x,y):
   return page.evaluate('([x,y])=>mask.getContext("2d").getImageData(x,y,1,1).data[3]',[x,y])
  assert alpha(333,118)<160
  page.set_viewport_size(dict(width=375,height=667))
  page.wait_for_timeout(400)
  assert alpha(187,210)<160
  page.click('#next')
  assert not page.query_selector('body.rain')
  page.click('#prev')
  assert page.query_selector('body.rain')
  page.emulate_media(reduced_motion='reduce')
  page.reload()
  page.wait_for_timeout(850)
  session=page.context.new_cdp_session(page)
  session.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':2})
  for event,y in [('touchStart',160),('touchMove',310),('touchMove',200),('touchEnd',0)]:
   points=[{'x':x,'y':y,'id':n} for n,x in enumerate([80,295])] if y else []
   session.send('Input.dispatchTouchEvent',{'type':event,'touchPoints':points})
  page.wait_for_timeout(350)
  assert alpha(80,245)<120 and alpha(295,245)<120
  assert alpha(187,160)>245 and alpha(187,310)>245
  page.click('#quiz')
  assert not page.locator('body.rain').count()
  assert not errors,errors
  print(flag,'passed')
  b.close()
