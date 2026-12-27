"""Verify spatial shortcuts against the live Web Audio graph in Chromium."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':320,'height':568})
    page.set_default_timeout(7000)
    errors = []
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.add_init_script("""window.panners=[];window.loops=[]
    const create=AudioContext.prototype.createStereoPanner
    AudioContext.prototype.createStereoPanner=function(){
      const n=create.call(this);panners.push(n);return n
    }
    const start=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(this.loop){loops.push(this);this.addEventListener('ended',()=>this.endedEarly=true)}
      return start.apply(this,args)
    }""")
    page.goto(sys.argv[1]+'?mix=66-100,21-50')
    page.wait_for_selector('#echo')
    for key in 'aawwwwww':
        page.keyboard.press(key)
    page.wait_for_function("loops.length===4 && loops.filter(n=>n.playbackRate.value>1.19).length===2")
    page.wait_for_function("Math.abs(panners[0].pan.value+.2)<.001")
    assert page.evaluate("panners[1].pan.value===0")
    page.keyboard.press('1')
    assert page.locator('#pads .lit').count()==1
    page.click('#play')
    page.click('#play')
    page.wait_for_function("Math.abs(panners.at(-2).pan.value+.2)<.001")
    page.click('#tune')
    page.click('#spatial summary')
    assert page.inner_text('#panValue')=='左20%'
    assert page.inner_text('#paceValue')=='120%'
    page.keyboard.press('s')
    assert page.inner_text('#paceValue')=='120%'
    assert page.eval_on_selector('#settings','e=>e.scrollWidth<=e.clientWidth')
    page.locator('#pan').press('End')
    page.wait_for_function("panners.at(-2).pan.value>.99")
    page.click('#done')
    page.keyboard.press('x')
    assert page.inner_text('#panValue')=='自動'
    assert page.inner_text('#paceValue')=='100%'
    page.keyboard.press('d')
    page.click('#quiz')
    page.keyboard.press('a')
    assert page.inner_text('#panValue')=='右10%'
    page.click('#quiz')
    page.click('#next')
    assert page.inner_text('#panValue')=='自動'
    assert not errors,errors
    # Promote a pinned scene while paused, then another during playback.
    page.goto(sys.argv[1]+'?mix=1-88,13-46,98-27')
    page.evaluate('''Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async text=>{window.copied=text}
    }})''')
    page.click('#tune')
    page.locator('#tracks button').first.click()
    assert page.inner_text('#play')=='▶'
    assert page.inner_text('#title')=='捏肉球'
    page.click('#listen')
    page.wait_for_function('loops.length===6')
    page.locator('#tracks button').first.click()
    page.wait_for_timeout(500)
    assert page.evaluate('loops.length===6 && !loops.some(node=>node.endedEarly)')
    assert page.inner_text('#title')=='史萊姆'
    assert page.locator('#tracks input').evaluate_all('els=>els.map(e=>e.valueAsNumber)')==[27,88,46]
    assert page.eval_on_selector('#settings','e=>e.scrollWidth<=e.clientWidth')
    page.click('#copyMix')
    assert page.evaluate('new URL(copied).searchParams.get("mix")')=='98-27,1-88,13-46'
    page.click('#done')
    assert not errors,errors
    native=browser.new_page()
    native.add_init_script('''window.AudioContext=undefined;window.webkitAudioContext=undefined;
      window.Audio=class extends Audio{constructor(url){super(url);window.player=this}}''')
    native.goto(sys.argv[1]+'?sound=1')
    native.wait_for_selector('#play')
    native.keyboard.press('s')
    native.wait_for_function("window.player && Math.abs(player.playbackRate-.95)<.001",timeout=5000)
    assert native.is_disabled('#pan')
    assert native.inner_text('#panValue')=='不支援'
    native.add_init_script('''window.beds=[];window.effects=[]
      const original=HTMLMediaElement.prototype.play
      HTMLMediaElement.prototype.play=function(){
        const promise=original.call(this)
        if(this.loop) beds.push(this)
        else promise.then(()=>effects.push(this.src))
        return promise
      }''')
    native.goto(sys.argv[1]+'?mix=1-88,98-46,13-27')
    native.click('#play')
    native.wait_for_function('beds.length===3 && beds.every(el=>el.currentTime>.1)')
    native.click('#tune')
    native.evaluate('window.before=beds.map(el=>el.currentTime)')
    native.locator('#tracks button').first.click()
    native.click('#done')
    native.wait_for_timeout(300)
    assert native.evaluate('beds.length===3 && beds.every((el,i)=>!el.paused && el.currentTime>before[i])')
    native.locator('canvas').first.click()
    native.wait_for_function("effects.some(src=>src.includes('slime-press'))",timeout=4000)
    for number,key in [(99,'sand'),(100,'fx44'),(102,'fx46'),(105,'fx47')]:
        native.goto(sys.argv[1]+'?sound='+str(number))
        native.wait_for_selector('#retryTray')
        native.click('#play')
        native.wait_for_function('beds.length===1 && beds[0].currentTime>.1',timeout=5000)
        native.evaluate('window.before=beds[0].currentTime')
        for i in range(1,4):
            native.keyboard.press(str(i))
            native.wait_for_function('n=>effects.length===n',arg=i,timeout=3000)
        hits=native.evaluate('effects')
        assert all(key+'-' in src for src in hits),hits
        assert all(a!=b for a,b in zip(hits,hits[1:])),hits
        assert native.evaluate('beds[0].currentTime>=before && !beds[0].paused')
        native.click('#next')
        native.wait_for_function('beds[0].paused && !beds[0].hasAttribute("src")',timeout=4000)
    paw=browser.new_page(viewport={'width':900,'height':600},has_touch=True)
    paw.add_init_script('''window.hits=[];window.pans=[]
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...a){
        if(!this.loop)hits.push(a[1])
        return start.apply(this,a)
      }
      const pan=AudioContext.prototype.createStereoPanner
      AudioContext.prototype.createStereoPanner=function(){
        const n=pan.call(this)
        pans.push(n)
        return n
      }''')
    paw.goto(sys.argv[1]+'?sound=13')
    paw.click('#play')
    paw.wait_for_timeout(1100)
    cdp=paw.context.new_cdp_session(paw)
    def spread(action,distance):
        cdp.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':[
            dict(x=675+j*distance,y=270,id=j+2) for j in [-1,1]
        ] if distance else []})
    spread('touchStart',24)
    initial=paw.evaluate('pans.slice(1).map(p=>p.pan.value).sort((a,b)=>a-b)')
    assert len(initial)==2 and initial[0]<-.18 and initial[1]>.18,initial
    spread('touchMove',42)
    paw.wait_for_function('pans.slice(1).every(p=>Math.abs(p.pan.value)>.34)',timeout=1500)
    assert paw.evaluate('hits.length===2 && hits[0]!==hits[1]')
    spread('touchEnd',0)
    browser.close()
    print('spatial checks passed')
