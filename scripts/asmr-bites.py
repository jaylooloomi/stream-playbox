"""Check that taps replay distinct sections from each decoded food clip."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b = pw.chromium.launch(args=['--disable-webgl'])
    p = b.new_page(viewport=dict(width=375,height=667))
    p.set_default_timeout(4500)
    p.add_init_script("""window.bites=[]
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop && this.buffer.duration>7) window.bed=this.buffer
      if(!this.loop) bites.push([this.buffer===bed,args[1],this.playbackRate.value])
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
    for n in range(90,98):
        p.click('#open')
        p.fill('#search',str(n).zfill(3))
        p.evaluate('window.bed=null; bites.length=pans.length=0')
        p.click('.pick')
        p.wait_for_function('!!window.bed')
        for i in range(6):
            p.mouse.move(45 if i%2==0 else 325,220)
            p.mouse.down()
            p.wait_for_timeout(145)
            pan=p.evaluate('pans[0].value')
            assert pan*(-1 if i%2==0 else 1)>.25,(n,pan)
            p.mouse.up()
        events=p.evaluate('bites')
        print(n,len(events),len(set(e[1] for e in events)))
        assert len(events)==6 and all(e[0] and .93<e[2]<1.07 for e in events)
        assert all(a[1]!=b[1] for a,b in zip(events,events[1:]))
    b.close()
