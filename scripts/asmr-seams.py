"""Measure 80 ms loop seam energy on decoded MP3s via the Vite dev server."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys, statistics
with sync_playwright() as pw:
    browser=pw.chromium.launch()
    page=browser.new_page()
    page.goto(sys.argv[1])
    paths=sorted(p.name for p in Path('games/asmr').glob('*.mp3') if p.name!='wheel.mp3')
    rows=page.evaluate("""async ([paths,linear])=>{
      const audio=await import('./audio.js')
      const ctx=new OfflineAudioContext(2,1,24000)
      const out=[]
      for(const path of paths){
        const b=await ctx.decodeAudioData(await (await fetch(path)).arrayBuffer())
        const channels=Array.from({length:b.numberOfChannels},(_,i)=>b.getChannelData(i))
        const n=3840
        let start=n,end=b.length
        if(!linear){
          const bounds=audio.blendLoop(b,path.slice(0,-4))
          start=bounds.start;end=bounds.end
        }else{
          for(const a of channels)for(let i=0;i<n;i++)
            a[end-n+i]=a[end-n+i]*(1-i/n)+a[i]*i/n
        }
        function power(pos){
          let e=0
          for(const a of channels)for(let i=0;i<n/2;i++) e+=a[pos+i]**2
          return 10*Math.log10(e/(n/2*channels.length)+1e-14)
        }
        const middle=power(end-n*3/4)
        const edges=[power(end-n*1.5),power(start)]
        const delta=middle-(edges[0]+edges[1])/2
        const jump=Math.max(...channels.map(a=>Math.abs(a[end-1]-a[start])))
        out.push([path,delta,middle,...edges,jump])
      }
      return out
    }""",[paths,"--linear" in sys.argv])
    print(len(rows),'median dB',round(statistics.median(r[1] for r in rows),2),
          'below -6 dB',sum(r[1]<-6 for r in rows),'above +6 dB',sum(r[1]>6 for r in rows))
    for name,*metrics in sorted(rows,key=lambda r:r[1])[:8]:
        print(name,*[round(x,3) for x in metrics])
    checked=set()
    for name,delta,mid,left,right,jump in rows:
        if name in ['purr.mp3','stream.mp3','leaves.mp3','fan.mp3']:
            print(name, 'seam dB',round(delta,2),'edge difference',round(abs(left-right),2))
            checked.add(name)
            if '--linear' not in sys.argv:
                assert abs(delta)<2 and abs(left-right)<4, (name,delta,left,right)
    assert len(checked)==4
    browser.close()
