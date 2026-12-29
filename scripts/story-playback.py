"""Exercise automatic narration and animated page turns in mobile Chromium."""
from playwright.sync_api import sync_playwright
import os,shutil
base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8461/vtuber-playbox/')
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which("chromium"),args=['--no-sandbox'])
    t=b.new_page(viewport=dict(width=375,height=812),is_mobile=True,has_touch=True)
    t.set_default_timeout(90000)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.goto(base+'#paper',wait_until='domcontentloaded')
    t.wait_for_selector('#paper li')
    links=t.locator('#paper li a').evaluate_all('els=>els.map(e=>e.href)')
    assert len(links)==20
    for n,url in enumerate(links,1):
        if not int(os.getenv("FIRST",1))<=n<=int(os.getenv("LAST",20)):continue
        t.goto(url+'?short=1',wait_until='domcontentloaded')
        t.wait_for_selector('#speak')
        assert t.evaluate('''()=>{
            const a=document.querySelector('#speak').getBoundingClientRect()
            const b=document.querySelector('#spread').getBoundingClientRect()
            return Math.abs(a.x+a.width/2-b.x-b.width/2)<1 &&
              Math.abs(a.y+a.height/2-b.y-b.height/2)<1
        }''')
        if n>1 and not os.getenv('FULL'):
            # Shorten pauses and decoded samples for the other 19 regression runs.
            t.evaluate("""()=>{
                const decode=AudioContext.prototype.decodeAudioData;
                AudioContext.prototype.decodeAudioData=async function(data){
                  const full=await decode.call(this,data);
                  const short=this.createBuffer(1,Math.floor(full.sampleRate*.24),full.sampleRate);
                  short.copyToChannel(full.getChannelData(0).slice(0,short.length),0);
                  return short
                };
                const timer=window.setTimeout;
                window.setTimeout=(fn,ms,...args)=>timer(fn,[300,680,120].includes(ms)?100:ms,...args);
            }""")

        t.evaluate("""()=>{
          window.poses={};window.images=[];window.pages=[];
          function watch(){
            const scene=document.querySelector('.directed');
            images.push(...[...scene.querySelectorAll('img')].map(i=>i.decode().then(()=>true,()=>false)));
            const seen=poses[scene.dataset.scene]=new Set();
            const sample=()=>seen.add([...scene.children].map(a=>a.style.transform).join('|'));
            sample();
            new MutationObserver(sample).observe(scene,{subtree:true,attributes:true,attributeFilter:['style']});
          }
          watch();
          new MutationObserver(watch).observe(document.querySelector('#folio'),{childList:true});window.lines=[];window.turns=0;
          const folio=document.querySelector('#folio'),sub=document.querySelector('#subtitle');
          new MutationObserver(()=>pages.push(folio.textContent)).observe(folio,{childList:true});
          new MutationObserver(()=>{if(sub.textContent)lines.push(sub.textContent)}).observe(sub,{childList:true});
          document.addEventListener('animationstart',e=>{if(e.animationName==='paper-turn')turns++});
        }""")
        t.tap('#speak')
        if n==1:
            t.wait_for_function("lines.length===1")
            t.tap('#speak')
            t.wait_for_timeout(180)
            snap="()=>[document.querySelector('canvas').toDataURL(),lines.length]"
            before=t.evaluate(snap)
            t.wait_for_timeout(3200)
            assert before==t.evaluate(snap)
            t.tap('#speak')
            t.wait_for_function('pages.length===1')
            t.wait_for_timeout(250)
            t.screenshot(path='/tmp/turn.jpg')
            t.wait_for_function('lines.length===3')
            t.wait_for_function("parseFloat(document.querySelector('.shutters').style.getPropertyValue('--opening'))>95")
            t.screenshot(path='/tmp/showtime.jpg')
        t.wait_for_function("document.querySelector('#speak').textContent.includes('重播')")
        result=t.evaluate('()=>[pages,lines,turns]')
        total=len(result[0])+1
        assert total==(5 if n==9 else 4),result
        assert result[0]==[f'{p} / {total}' for p in range(2,total+1)]
        assert ''.join(result[1])==t.evaluate("""async n=>(await(await fetch('../../paper/voice/'+n+'.json')).json()).flat().map(l=>l.text).join('')""",n)
        assert result[2]==total-1,result
        motion=t.evaluate('Object.values(poses).map(s=>s.size)')
        assert len(motion)==total and min(motion)>=2,(n,motion)
        assert all(t.evaluate('Promise.all(images)')),(n,'missing artwork')
        t.evaluate("Promise.all([...document.querySelectorAll('.stand img')].map(i=>i.decode()))")
        assert not errors,errors
        if n==1:
            t.tap('#speak')
            assert t.inner_text('#folio')=='1 / 4'
            t.tap('#halt')
            t.wait_for_timeout(900)
            assert t.is_hidden('#host') and not t.inner_text('#subtitle')
        if n==20:
            t.emulate_media(reduced_motion='reduce')
            t.tap('#speak')
            t.wait_for_function("document.querySelector('#folio').textContent==='2 / 4'")
            assert t.evaluate('turns')==total-1
            t.tap('#halt')
        print('PASS',n,total,len(result[1]),flush=True)
    b.close()
