"""Check the actual decoded pad attacks on the Vite development server."""
from playwright.sync_api import sync_playwright
import sys

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--disable-webgl'])
    page=browser.new_page()
    page.set_default_timeout(7000)
    page.add_init_script("""
      window.hits=[]
      const original=AudioBufferSourceNode.prototype.start
      AudioBufferSourceNode.prototype.start=function(at,offset,...rest){
        if(this.loop && this.buffer.duration>7.9)window.loaded=this.buffer
        if(!this.loop)hits.push({offset,rate:this.playbackRate.value,real:this.buffer===window.loaded})
        return original.call(this,at,offset,...rest)
      }
    """)
    page.goto(sys.argv[1]+'?sound=66')
    for rate in [44100,48000]:
        attacks=page.evaluate("""async rate=>{
          const {tapVariants}=await import('./attacks.js')
          const {library}=await import('./library.js')
          const {sampleKey}=await import('./audio.js')
          const decoder=new OfflineAudioContext(2,1,rate)
          const attacks=[]
          for(const sound of library.slice(65,73)){
            const key=sampleKey(sound)
            const data=await(await fetch(key+'.mp3')).arrayBuffer()
            const buffer=await decoder.decodeAudioData(data)
            const raw=buffer.getChannelData(0)
            for(const v of tapVariants(key,buffer)){
              const clip=raw.slice(Math.round(v.offset*rate),Math.round((v.offset+v.duration)*rate))
              const peak=Math.max(...clip.map(Math.abs))
              const ms=clip.findIndex(x=>Math.abs(x)>peak*.2)*1000/rate
              if(ms<2||ms>22||peak*v.gain>.421||v.rms*v.gain>.066)
                throw Error(JSON.stringify({key,ms,peak,v}))
              attacks.push(ms)
            }
          }
          return attacks
        }""",rate)
        print(rate,len(attacks),min(attacks),max(attacks))
        assert len(attacks)==24
    for n in range(66,74):
        page.goto(sys.argv[1]+f'?sound={n}')
        page.click('#play')
        page.wait_for_function('!!window.loaded')
        for key in '1234512345':
            page.keyboard.press(key)
        hits=page.evaluate('hits')
        assert len(hits)==10 and all(h['real'] for h in hits),hits
        assert all(a['offset']!=b['offset'] for a,b in zip(hits,hits[1:]))
        assert all(a['rate']<b['rate'] for a,b in zip(hits[:4],hits[1:5]))
        print(n,'passed')
    browser.close()
