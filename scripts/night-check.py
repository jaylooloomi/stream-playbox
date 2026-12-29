"""Decode real bundles and step the browser audio clock through each cue on Vite dev."""
import os,re,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
root=os.getenv('PLAYBOX_URL','http://127.0.0.1:8591/vtuber-playbox/')
width=int(sys.argv[1])
custom='--custom' in sys.argv
paths={int(m[1]):f.parent.as_posix() for f in Path('games').glob('paper-*/index.html') if (m:=re.search('data-id="(\\d+)"',f.read_text()))}
with sync_playwright() as w:
 b=w.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox'])
 t=b.new_page(viewport=dict(width=width,height=844),has_touch=width<600,is_mobile=width<600)
 errors=[]
 t.on('pageerror',lambda e:errors.append(str(e)))
 t.add_init_script("""document.addEventListener('DOMContentLoaded',()=>{
  const el=document.createElement('style');el.textContent='*{animation:none!important;transition:none!important;filter:none!important;backdrop-filter:none!important}.book-turn,.puppets{display:none!important}';document.head.append(el)
 })""")
 t.add_init_script("""window.WebSocket=class{addEventListener(){} send(){} close(){}};let v=1,raf=requestAnimationFrame,delay=setTimeout,play=AudioBufferSourceNode.prototype.start;
 window.queue=[];window.clips=[];
 Object.defineProperty(AudioContext.prototype,'currentTime',{get:()=>v});
 AudioContext.prototype.getOutputTimestamp=function(){return {contextTime:v,performanceTime:performance.now()}};
 AudioBufferSourceNode.prototype.start=function(when){
   clips.push([when,this.buffer.duration,this.playbackRate.value,this.buffer.getChannelData(0).some(x=>Math.abs(x)>.01)]);
   play.call(this,0,0,.04)
 };
 window.requestAnimationFrame=f=>f.name==='tick'?queue.push(f):f.name==='draw'?0:raf(f);
 window.advance=s=>{v=s;queue.shift()()};
 window.setTimeout=(f,m,...a)=>delay(f,[300,680].includes(m)?1:m,...a);
 """)
 if custom:
  t.add_init_script("""Object.defineProperty(window,'speechSynthesis',{value:null});
    const timeout=window.setTimeout;
    window.setTimeout=(fn,m,...a)=>timeout(fn,m>=2200&&m<6000?4:m,...a)""")
 for n in sorted(paths):
  if not int(os.getenv('FIRST',1))<=n<=int(os.getenv('LAST',20)):continue
  data=json.loads(Path(f'src/paper/night/{n}.json').read_text())
  for lang,pages in data.items():
   if t.url!="about:blank":t.evaluate("localStorage.clear()")
   t.goto(root+paths[n]+'/?test='+lang,wait_until='domcontentloaded')
   t.wait_for_selector('#language',state='attached')
   t.evaluate("l=>{const s=document.querySelector('#language');s.value=l;s.dispatchEvent(new Event('change'))}",'zh-TW' if lang=='zh' else lang)
   if custom:
    bank=json.loads(Path(f'src/paper/voyage/{lang}.json').read_text())
    mood=n%5
    cast=json.loads(Path('src/paper/leads/0.json').read_text())[lang]
    data_book=json.loads(Path(f'src/paper/leads/{n}.json').read_text())
    t.evaluate("""([m,n])=>{
      const form=document.querySelector('#wizard');
      form.elements.child.value='小葵';
      form.elements.feeling.value=['怕黑','難過','生氣','開心','平靜'][m];
      form.elements.age.value=String(1+n%12);
      form.querySelectorAll('input[type=radio]')[n%3].checked=true;
      for(const field of ['child','feeling']) form.elements[field].dispatchEvent(new Event('input',{bubbles:true}));
      form.requestSubmit()
    }""",[mood,n])
    pages=[]
    for i,line in enumerate(data_book[lang]):
     rows=[cast[0]] if i in (0,6,12,19) else []
     if not i:rows.extend([cast[8+n%3],bank[84+int(n%12>=5)]])
     if i in (3,10,18):rows.append(bank[88+3*mood+[3,10,18].index(i)])
     if i in (5,14):rows.append(cast[5+n%3])
     if i==19:rows.append(cast[11+n%3])
     pages.append(rows+[line])
    assert '小葵' in t.text_content('h1')
   t.evaluate("document.querySelector('#transcript').click()")
   assert t.text_content('#fullText').endswith(''.join(r['script'] for r in pages[0]))
   t.evaluate("document.querySelector('#speak').click()")
   if custom:
    err=t.evaluate("""async([pages,pal,cast])=>{
      const q=s=>document.querySelector(s);
      for(let i=0;i<pages.length;i++){
        const until=performance.now()+30000;
        while(!queue.length&&performance.now()<until)await new Promise(r=>setTimeout(r,3));
        if(!queue.length) return ['no frame',i,q('#notice').textContent];
        if (q('#folio').textContent!==(i+1)+' / 20'|| !q('.story-cast [data-actor=child]') ||
          !q('.story-cast [data-actor='+pal+']') || !q('.story-cast [data-actor='+cast[i][2]+']'))return ['cast',i];
        await Promise.all([...document.querySelectorAll('#plate,.story-cast img')].map(el=>el.decode()));
        for(const row of pages[i]){
          const [at,d,rate,ok]=clips.at(-1);
          if(!ok||Math.abs(d-row.sec)>.08)return ['audio',at,d,rate,ok,row.sec];
          for(const [s,text] of row.captions){
            advance(at+(s+.005)/rate);
            const sub=q('#subtitle');
            if(sub.textContent!==text||sub.scrollWidth>sub.clientWidth+2)return [text,sub.textContent];
          }
          advance(at+(d+.001)/rate);
        }
        if(document.documentElement.scrollWidth>innerWidth+1)return ['overflow',i];
      }
    }""",[pages,['rabbit','bear','fox'][n%3],data_book['cast']])
    assert not err and not errors,(n,lang,err,errors)
    print(width,n,lang,len(pages),flush=True)
    continue
   for i,page in enumerate(pages):
    t.wait_for_function('queue.length>0',timeout=30000,polling=5)
    result=t.evaluate("""rows=>{
      for(const row of rows){
        const [at,d,rate,ok]=clips.at(-1);
        if(!ok||Math.abs(d-row.sec)>.08)return ['audio',at,d,rate,ok,row.sec];
        for(const [s,text] of row.captions){
          advance(at+(s+.005)/rate);
          const sub=document.querySelector('#subtitle');
          if(sub.textContent!==text || sub.scrollWidth>sub.clientWidth+2)return [text,sub.textContent,sub.clientWidth,sub.scrollWidth];
        }
        advance(at+(d+.001)/rate);
      }
      return document.documentElement.scrollWidth<=innerWidth+1
    }""",page)
    assert result is True,(n,lang,i,result)
   assert not errors,errors
   print(width,n,lang,len(pages),flush=True)
 b.close()
