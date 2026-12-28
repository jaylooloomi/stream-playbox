"""Check that taps replay distinct sections from each decoded keyboard and mouse clip."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
  for flag in ['--enable-unsafe-swiftshader','--disable-webgl']:
    b = pw.chromium.launch(args=[flag])
    p = b.new_page(has_touch=True,viewport=dict(width=375,height=667))
    p.set_default_timeout(4500)
    p.add_init_script("""window.bites=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop && this.buffer.duration>7) window.bed=this.buffer
      if(!this.loop) bites.push([this.buffer===bed,args[1],this.playbackRate.value,this.buffer.duration])
      return start.apply(this,args)
    }
    const create=AudioContext.prototype.createStereoPanner
    window.pans=[]
    AudioContext.prototype.createStereoPanner=function(){
      const node=create.call(this)
      pans.push(node.pan)
      return node
    }""")
    p.goto(os.getenv('ASMR_URL','http://127.0.0.1:5267/games/asmr/'))
    for n in [132,133]:
        p.click('#open')
        p.fill('#search',str(n).zfill(3))
        p.evaluate('window.bed=null; bites.length=pans.length=0')
        p.click('.pick')
        p.wait_for_function('!!window.bed')
        count=5 if n==132 else 2
        start=187.5-(count-1)*375*.175/2
        p.mouse.move(start,310)
        p.mouse.down()
        p.wait_for_timeout(300)
        p.mouse.move(start+1,310)
        assert p.evaluate('bites.length') == 1
        p.mouse.move(375-start,310,steps=count*3)
        p.mouse.up()
        for i in range(count):
            p.keyboard.press(str(i+1))
        events=p.evaluate('bites')
        pan=p.evaluate('pans.slice(1).map(v=>v.value)')
        print(n,flag,len(events),pan)
        assert len(events)==2*count and all(e[0] for e in events),events
        assert all(a[1]!=b[1] for a,b in zip(events,events[1:]))
        assert pan[0]<0 and pan[-1]>0
        p.keyboard.down('1')
        p.evaluate("window.dispatchEvent(new Event('blur'))")
        p.evaluate("document.body.dispatchEvent(new KeyboardEvent('keydown',{bubbles:true,key:'1',code:'Digit1'}))")
        p.keyboard.up('1')
        assert p.evaluate('bites.length') == count*2+2
    p.evaluate('bites.length=0')
    p.touchscreen.tap(155,265)
    p.touchscreen.tap(220,265)
    p.touchscreen.tap(187,267)
    p.touchscreen.tap(187,355)
    assert p.evaluate('bites.length')==3
    p.keyboard.press('3')
    p.mouse.move(187,268)
    p.mouse.wheel(0,-120)
    p.wait_for_function('bites.length===5')
    assert p.evaluate('pans.slice(-5).map(p=>Math.sign(p.value))') == [-1,1,0,0,0]
    p.mouse.down()
    p.mouse.move(193,271)
    assert p.evaluate('bites.length')==6
    p.mouse.move(193,301)
    p.mouse.up()
    assert p.evaluate('bites.length')==7
    assert p.evaluate('pans.slice(-2).every(p=>p.value===0)')
    for i in range(12):
        p.keyboard.press('3')
        p.wait_for_timeout(70)
    events=p.evaluate('bites')
    assert all(e[0] for e in events[:2])
    wheel=events[2:]
    print(flag,len(wheel),sorted(set(e[1] for e in wheel)))
    assert len(wheel)==17 and all(abs(e[3]-3.6)<.02 for e in wheel)
    assert all(a[1]!=b[1] for a,b in zip(wheel,wheel[1:]))
    p.route('**/wheel.mp3', lambda route: route.abort())
    p.goto(os.getenv('ASMR_URL','http://127.0.0.1:5267/games/asmr/')+'?sound=133')
    p.wait_for_selector('#art img[data-scene="133"]')
    p.click('#play')
    p.wait_for_function('!!window.bed')
    for digit in '132':
        p.keyboard.press(digit)
    assert p.evaluate('bites.length===3 && bites.every(e=>e[0])')
    b.close()
