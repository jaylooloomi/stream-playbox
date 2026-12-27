"""Observe a real 20-second automatic transition, delaying the second MP3."""
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-webgl'])
    page=browser.new_page()
    errors=[]
    page.on('pageerror',lambda exc:errors.append(str(exc)))
    page.add_init_script("""
      localStorage.asmrStars='[17,20]'
      localStorage.asmrPlayback='{"favorites":true}'
      window.events=[]
      window.readings=[]
      const fetchOriginal=window.fetch
      window.fetch=async function(url,...rest){
        if(String(url).includes('stream') && String(url).includes('.mp3')){
          events.push(['fetch',performance.now()])
          await new Promise(resolve=>setTimeout(resolve,1500))
        }
        return fetchOriginal.call(this,url,...rest)
      }
      const decode=HTMLImageElement.prototype.decode
      HTMLImageElement.prototype.decode=async function(){
        const result=await decode.call(this)
        if(this.src.includes('21-hd')){
          await new Promise(resolve=>setTimeout(resolve,1200))
          events.push(['painting',performance.now(),document.querySelector('#art img')?.dataset.scene])
        }
        return result
      }
      const begin=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.loop)events.push(['loop',performance.now()])
        return begin.apply(this,args)
      }
      const stop=AudioBufferSourceNode.prototype.stop
      AudioBufferSourceNode.prototype.stop=function(t){
        if(this.loop)events.push(['stop',performance.now(),t-this.context.currentTime])
        return stop.call(this,t)
      }
      const create=AudioContext.prototype.createAnalyser
      AudioContext.prototype.createAnalyser=function(){
        const meter=create.call(this)
        const data=new Float32Array(256)
        setInterval(()=>{
          meter.getFloatTimeDomainData(data)
          readings.push([performance.now(),Math.max(...data.map(Math.abs))])
        },50)
        return meter
      }
    """)
    page.goto(sys.argv[1]+'?sound=18')
    page.click('#auto')
    page.wait_for_function("events.filter(x=>x[0]==='loop').length===4",timeout=32000)
    page.wait_for_selector('#art .departing',timeout=1000)
    interrupt='--interrupt' in sys.argv
    page.wait_for_timeout(150 if interrupt else 1600)
    if not interrupt:
        assert page.locator('#art img').count()==1
    events=page.evaluate("events")
    print(events,flush=True)
    transition=next(e for e in events if e[0]=='stop')
    request=next(e for e in events if e[0]=='fetch')
    peak=[v for t,v in page.evaluate('readings') if abs(t-transition[1])<1200]
    print('peak range',min(peak),max(peak),flush=True)
    page.click('#play')
    page.wait_for_timeout(450)
    assert page.evaluate("readings.at(-1)[1]")<.00001
    assert not errors,errors
    browser.close()
    illustration=next(e for e in events if e[0]=='painting')
    assert illustration[1]<transition[1]-1000 and illustration[2]=='18'
    assert request[1]<transition[1]-2000
    assert transition[2]>=1 and min(peak)>.00001 and max(peak)<.9
