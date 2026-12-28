"""Play every fixed book in touch Chromium, measuring each decoded cue against its subtitle."""
import os,json,shutil,re,sys,csv
from pathlib import Path
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]
base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8461/vtuber-playbox/')
urls={int(re.search(r'data-id="(\d+)"',f.read_text()).group(1)):base+'games/'+f.parent.name+'/' for f in (root/'games').glob('paper-*/index.html') if 'data-id=' in f.read_text()}
instrument=r"""locale=>{
 localStorage.setItem('pawty_portal_locale',locale);
 Object.defineProperty(window,'speechSynthesis',{value:{getVoices:()=>[],speak(){throw Error('device speech')}}});
 window.cues=[];window.poses={};window.turns=0;
 document.addEventListener('animationstart',e=>{if(e.animationName==='paper-turn')turns++});
 const play=AudioBufferSourceNode.prototype.start;
 AudioBufferSourceNode.prototype.start=function(when,...args){
   const a=this.buffer.getChannelData(0);
   let peak=0;
   for(const v of a)peak=Math.max(peak,Math.abs(v));
   const onset=a.findIndex(v=>Math.abs(v)>=.05*peak)/this.buffer.sampleRate;
   const c=this.context;
   const scene=document.querySelector('.directed');
   const seen=poses[scene.dataset.scene]??=new Set();
   const row={page:scene.dataset.scene,peak,onset,mouth:0,text:'',delta:null};
   cues.push(row);
   if(!seen.size){
     const sample=()=>seen.add([...scene.children].map(e=>e.style.transform).join('|'));
     sample();
     new MutationObserver(sample).observe(scene,{attributes:true,subtree:true,attributeFilter:['style']});
   }
   const observer=new MutationObserver(()=>{
     if(cues.at(-1)!==row){observer.disconnect();return}
     row.mouth=Math.max(row.mouth,Number(document.querySelector('#mouth').getAttribute('ry')));
     const text=document.querySelector('#subtitle').textContent;
     if(row.delta===null&&text&&text!==cues.at(-2)?.text){
       const stamp=c.getOutputTimestamp();
       const audible=stamp.contextTime>0 ? stamp.contextTime+(performance.now()-stamp.performanceTime)/1000 : c.currentTime-(c.baseLatency||0)-(c.outputLatency||0);
       row.delta=+(1000*(audible-when-onset)).toFixed(1);
       row.text=text;
     }
   });
   observer.observe(document.querySelector('#host'),{childList:true,subtree:true,attributes:true,attributeFilter:['ry']});
   return play.call(this,when,...args);
 };
}"""
def run(lang,books):
    dest=Path(os.getenv('REPORT','/tmp/dub-report'))/lang
    dest.mkdir(exist_ok=True,parents=True)
    with sync_playwright() as w:
        opts={}
        if base.startswith('https:') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.getenv('HTTPS_PROXY')}
        b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox','--disable-gpu','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows'],**opts)
        t=b.new_page(viewport=dict(width=375,height=812),is_mobile=True,has_touch=True)
        t.set_default_timeout(120000)
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.add_init_script('('+instrument+')('+json.dumps(lang)+')')
        failed=[]
        for n in books:
            errors.clear()
            path=root/'public/paper/voice'/('' if lang=='zh-TW' else lang)/f'{n}.json'
            manifest=json.loads(path.read_text())
            lines=sum(manifest,[])
            t.goto(urls[n]+'?short=1',wait_until='domcontentloaded')
            t.wait_for_selector('#language')
            assert t.input_value('#language')==lang
            t.tap('#speak')
            t.wait_for_function('document.querySelector("#speak").textContent.includes("↻")')
            data=t.evaluate('()=>({cues,turns,poses:Object.values(poses).map(s=>s.size),width:document.documentElement.scrollWidth})')
            data['errors']=errors[:]
            (dest/f'{n}.json').write_text(json.dumps(data,ensure_ascii=False,indent=1))
            cues=data['cues']
            checks={'script':[c['text'] for c in cues]==[v['text'] for v in lines],
                    'lips':all(c['mouth']>1 and c['peak']>.01 for c in cues),
                    'sync':all(c['delta']!=None and abs(c['delta'])<=120 for c in cues),
                    'poses':len(data['poses'])==len(manifest) and min(data['poses'])>=2,
                    'turns':data['turns']==len(manifest)-1,
                    'layout':data['width']<=375,'runtime':not errors}
            faults=[k for k,v in checks.items() if not v]
            if faults:failed.append((n,faults))
            print(lang,n,len(cues),max([abs(c['delta'] or 0) for c in cues]+[0]),faults or 'PASS',flush=True)
        b.close()
        assert not failed,failed
if __name__=='__main__':run(sys.argv[1],list(map(int,sys.argv[2:])) or range(1,21))
