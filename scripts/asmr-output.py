"""Check the final Web Audio signal across rapid mix changes in Chromium."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page(viewport={'width': 390, 'height': 844})
    page.set_default_timeout(8000)
    page.add_init_script("""
      window.sources=[]
      const start=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.loop)sources.push(this)
        return start.apply(this,args)
      }
      const create = AudioContext.prototype.createAnalyser
      AudioContext.prototype.createAnalyser = function(){
        window.output = create.call(this)
        return output
      }
    """)
    page.goto(sys.argv[1]+'?mix=21-90,23-70,26-60')
    page.click('#play')
    page.click('#tune')
    page.evaluate("""async () => {
      const ctx=output.context
      const src = `class Meter extends AudioWorkletProcessor {
        constructor(){
          super()
          this.frames=0; this.sum=0; this.peak=0
        }
        process(inputs){
          const channels=inputs[0]
          if (!channels.length)return true
          for(const ch of channels)for(const s of ch){
            this.sum+=s*s/channels.length
            this.peak=Math.max(this.peak,Math.abs(s))
          }
          this.frames+=channels[0].length
          if(this.frames>=sampleRate*.02){
            this.port.postMessage([Math.sqrt(this.sum/this.frames),this.peak])
            this.frames=0;this.sum=0;this.peak=0
          }
          return true
        }
      }
      registerProcessor('meter',Meter)`
      const url=URL.createObjectURL(new Blob([src],{type:'text/javascript'}))
      await ctx.audioWorklet.addModule(url)
      URL.revokeObjectURL(url)
      window.windows=[]
      window.meter=new AudioWorkletNode(ctx,'meter',{numberOfOutputs:0})
      meter.port.onmessage=e=>windows.push(e.data)
      output.connect(meter)
    }""")
    page.wait_for_function('windows.length>45')
    page.evaluate('windows.length=0')
    for _ in range(18):
        page.locator('#tracks button').first.click()
        page.wait_for_timeout(85)
    page.wait_for_timeout(350)
    data = page.evaluate('windows.splice(0)')
    rms, peak = zip(*data)
    print('switches',len(rms),min(rms),max(rms),max(peak))
    assert len(rms)>70 and min(rms)>.0001 and max(peak)<.9
    page.click('#done')
    page.click('#open')
    page.fill('#search','023')
    page.evaluate('sources.forEach(n=>n.addEventListener("ended",()=>n.wasStopped=true))')
    page.click('.choice button:nth-child(2)')
    page.wait_for_function('sources.length===8')
    assert page.inner_text('#play')=='▶'
    page.click('.choice button:nth-child(2)')
    page.wait_for_timeout(450)
    assert page.inner_text('#play')=='Ⅱ'
    assert page.evaluate('sources.length===8 && sources.slice(0,6).every(n=>!n.wasStopped)')
    page.click('.choice button:nth-child(2)')
    page.wait_for_function('sources.length===10')
    assert '換主音' in page.inner_text('.pick')
    page.click('.pick')
    assert page.inner_text('#title')=='葉間風'
    page.click('#tune')
    assert page.locator('#tracks input').evaluate_all('els=>els.map(e=>e.valueAsNumber)')==[70,60,90]
    assert page.evaluate('sources.length===10 && sources.slice(0,6).every(n=>!n.wasStopped)')
    assert page.evaluate('windows.length>0 && windows.every(x=>x[0]>.0001)')
    page.click('#listen')
    page.wait_for_timeout(500)
    page.locator('#tracks button').first.click()
    page.wait_for_timeout(300)
    print('pause',page.evaluate('Math.max(...windows.slice(-10).map(x=>x[1]))'))
    assert page.evaluate('windows.length>20 && windows.slice(-10).every(x=>x[1]<.00001)')
    page.click('#listen')
    page.wait_for_timeout(600)
    assert page.evaluate('windows.slice(-10).every(x=>x[0]>.0001)')
    page.click('#listen')
    page.click('#done')
    page.click('#open')
    page.fill('#search','021')
    assert '換主音' in page.inner_text('.pick')
    page.click('.pick')
    assert page.inner_text('#title')=='溪流'
    assert page.inner_text('#play')=='Ⅱ'
    page.wait_for_timeout(600)
    assert page.evaluate('windows.slice(-10).every(x=>x[0]>.0001)')
    page.click('#tune')
    for slider in page.locator('#tracks input').all():
        slider.press('Home')
    page.click('#done')
    page.click('#open')
    page.fill('#search','')
    buttons = page.locator('.choice button:nth-child(2)')
    buttons.nth(0).click()
    buttons.nth(1).click()
    page.wait_for_timeout(650)
    assert page.evaluate('windows.slice(-10).every(x=>x[1]<.00001)')
    page.wait_for_function("document.querySelector('#play').textContent==='Ⅱ'")
    page.click('#close')
    page.wait_for_timeout(350)
    assert page.evaluate('windows.slice(-10).every(x=>x[1]<.00001)')
    print('Muted mix remained silent across two previews and timeout')
    browser.close()
