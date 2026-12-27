"""Measure real-time post-mix peaks and 400 ms RMS windows in Chromium."""
import sys
from playwright.sync_api import sync_playwright

PROBE = """
const original = AudioContext.prototype.createAnalyser
AudioContext.prototype.createAnalyser = function(){
 const meter = original.call(this)
 window.attach = async () => {
   const url=URL.createObjectURL(new Blob([`
   class Meter extends AudioWorkletProcessor {
     constructor() {super(); this.n=0; this.sum=0; this.peak=0}
     process([channels]) {
       if (!channels.length) return true
       for (const channel of channels) for (const v of channel) {
         this.peak=Math.max(this.peak,Math.abs(v))
         this.sum+=v*v
       }
       this.n+=channels[0].length
       if (this.n>=sampleRate*.4) {
         this.port.postMessage({peak:this.peak,rms:Math.sqrt(this.sum/this.n/channels.length)})
         this.n=this.sum=this.peak=0
       }
       return true
     }
   }
   registerProcessor('meter',Meter)
   `],{type:'text/javascript'}))
   await this.audioWorklet.addModule(url)
   URL.revokeObjectURL(url)
   window.samples=[]
   window.probe=new AudioWorkletNode(this,'meter',{numberOfOutputs:0})
   probe.port.onmessage=e=>samples.push(e.data)
   meter.connect(probe)
 }
 return meter
}
let seed = 47
Math.random = () => ((seed = (Math.imul(1664525,seed)+1013904223)>>>0)/4294967296)
"""

def measure(browser, url, mix, action):
    page = browser.new_page()
    page.add_init_script(PROBE)
    page.goto(url+'?mix='+mix)
    page.eval_on_selector('#vol','e=>e.value=100')
    page.click('#play')
    page.evaluate('attach()')
    page.wait_for_timeout(2050)
    if action == 'tap':
        page.evaluate("""async()=>{for(let i=0;i<24;i++){
          document.querySelectorAll('#pads button').forEach(b=>b.click())
          await new Promise(resolve=>setTimeout(resolve,75))
        }}""")
    elif action == 'splash':
        page.evaluate("""()=>{
          window.drops=[]
          const start=OscillatorNode.prototype.start
          OscillatorNode.prototype.start=function(at){
            drops.push(at-this.context.currentTime)
            return start.call(this,at)
          }
        }""")
        session=page.context.new_cdp_session(page)
        session.send('Emulation.setTouchEmulationEnabled',{'enabled':True,'maxTouchPoints':5})
        points=[{'x':640+(i-2)*52,'y':265,'id':i} for i in range(5)]
        for _ in range(18):
            session.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':points})
            session.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            page.wait_for_timeout(95)
        count,delay=page.evaluate('[drops.length,Math.max(...drops)]')
        assert count==90 and delay<=.029,(count,delay)
    elif action == 'switch':
        for _ in range(8):
            page.click('#next')
            page.wait_for_timeout(140)
    elif action == 'pop':
        for key in '123455432112345':
            page.keyboard.press(key)
            page.wait_for_timeout(100)
    page.wait_for_timeout(1250)
    samples = page.evaluate('samples')
    page.click('#play')
    page.wait_for_timeout(1100)
    tail = page.evaluate('samples.at(-1).peak')
    page.close()
    peak = max(s['peak'] for s in samples)
    rms = [round(s['rms'],4) for s in samples]
    print(mix,action,round(peak,4),rms,tail,flush=True)
    return len(samples)>=7 and 0<peak<.89 and tail<.0001 and min(rms)>0

if __name__=='__main__':
    with sync_playwright() as pw:
        browser=pw.chromium.launch(args=['--disable-webgl'])
        results=[measure(browser,sys.argv[1],mix,action) for mix,action in [
            ('66-100,21-100,24-100','tap'),
            ('69-100,18-100,28-100','tap'),
            ('84-100,21-100,24-100','pop'),
            ('106-100,21-100,24-100','switch'),
            ('106-100,21-100,24-100','splash'),
        ] if len(sys.argv)==2 or action in sys.argv[2:]]
        browser.close()
        assert results and all(results), results
