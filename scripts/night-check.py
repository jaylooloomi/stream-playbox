"""Decode real bundles and step the browser audio clock through each cue on Vite dev."""
import os,re,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=os.getenv('PLAYBOX_URL','http://127.0.0.1:8591/vtuber-playbox/')
width=int(sys.argv[1])
paths={int(m[1]):f.parent.as_posix() for f in Path('games').glob('paper-*/index.html') if (m:=re.search('data-id="(\\d+)"',f.read_text()))}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=width,height=844),has_touch=width<600,is_mobile=width<600)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.route('https://**/*',lambda r:r.abort())
 t.add_init_script("""let v=1,raf=requestAnimationFrame,delay=setTimeout,play=AudioBufferSourceNode.prototype.start;
 window.queue=[];window.clips=[];
 Object.defineProperty(AudioContext.prototype,'currentTime',{get:()=>v});
 AudioContext.prototype.getOutputTimestamp=function(){return {contextTime:v,performanceTime:performance.now()}};
 AudioBufferSourceNode.prototype.start=function(when){
   clips.push([when,this.buffer.duration,this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01)]);
   play.call(this,0,0,.04)
 };
 window.requestAnimationFrame=f=>f.name==='tick'?queue.push(f):raf(f);
 window.advance=s=>{v=s;queue.shift()()};
 window.setTimeout=(f,m,...a)=>delay(f,[300,680].includes(m)?15:m,...a);
 """)
 for n in sorted(paths):
  data=json.loads(Path(f'src/paper/night/{n}.json').read_text())
  for lang,pages in data.items():
   if t.url!="about:blank":t.evaluate("localStorage.clear()")
   t.goto(root+paths[n]+'/?test='+lang,wait_until='domcontentloaded')
   t.wait_for_selector('#language')
   t.select_option('#language','zh-TW' if lang=='zh' else lang)
   t.evaluate("document.querySelector('#transcript').click()")
   assert t.text_content('#fullText')==''.join(r['script'] for r in pages[0])
   t.evaluate("document.querySelector('#speak').click()")
   for i,page in enumerate(pages):
    t.wait_for_function('queue.length>0',timeout=8000)
    result=t.evaluate("""rows=>{
      for(const row of rows){
        const [at,d,ok]=clips.at(-1);
        if(!ok||Math.abs(d-row.sec)>.08)return ['audio',at,d,ok,row.sec];
        for(const [s,text] of row.captions){
          advance(at+s+.005);
          const sub=document.querySelector('#subtitle');
          if(sub.textContent!==text || sub.scrollWidth>sub.clientWidth+2)return [text,sub.textContent,sub.clientWidth,sub.scrollWidth];
        }
        advance(at+d+.001);
      }
      return document.documentElement.scrollWidth<=innerWidth+1
    }""",page)
    assert result is True,(n,lang,i,result)
   assert not errors,errors
   print(width,n,lang,len(pages),flush=True)
 b.close()
