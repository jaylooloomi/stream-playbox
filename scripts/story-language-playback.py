"""Check translated subtitles, voice routing, pause and language changes on a mobile viewport."""
import os,shutil
from playwright.sync_api import sync_playwright
base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8552/vtuber-playbox/')
with sync_playwright() as w:
    opts={}
    if base.startswith('https:') and os.getenv('HTTPS_PROXY'):opts['proxy']={'server':os.getenv('HTTPS_PROXY')}
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'],**opts)
    t=b.new_page(viewport=dict(width=320,height=760),has_touch=True,is_mobile=True)
    errors=[]
    t.on('pageerror',lambda e:errors.append(str(e)))
    t.set_default_timeout(90000)
    t.add_init_script("""window.spoken=[];
      const voices=['en-US','ko-KR','ja-JP'].map(lang=>({lang,localService:true}));
      window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
      Object.defineProperty(window,'speechSynthesis',{value:{
        getVoices:()=>window.noVoice?[]:voices,
        cancel(){},pause(){},resume(){},speak(v){
          spoken.push([v.voice.lang,v.text]);v.onstart();
          setTimeout(()=>v.onend?.({type:'end'}),250);
        }
      }})""")
    t.goto(base+'games/paper-bedtime/?short=1',wait_until='domcontentloaded')
    t.wait_for_selector('#language')
    t.tap('#next')
    t.select_option('#language','ja')
    t.tap('#speak')
    refs=[]
    requests=[]
    t.on('request',lambda r:requests.append(r.url))
    for lang in ['ja','ko','en']:
        if lang!='ja':t.select_option('#language',lang)
        t.wait_for_function("""lang=>{
          const sub=document.querySelector('#subtitle').textContent;
          return !spoken.length && sub && sub===document.querySelector('#line').textContent.slice(0,sub.length) &&
            document.querySelector('#language').value===lang && Number(document.querySelector('#mouth').getAttribute('ry'))>1
        }""",arg=lang)
        if lang!='ja':assert any('/voice/'+lang+'/1.bin' in u for u in requests),requests
        assert t.inner_text('#folio')=='2 / 4'
        refs.append(t.evaluate("""()=>[...document.querySelectorAll('nav a,#language,#halt,#speak,#spread,#host,#prev,#next')].map(el=>{
          const r=el.getBoundingClientRect();return [r.x,r.y+scrollY,r.width,r.height]})"""))
    assert refs[0]==refs[1]==refs[2],refs
    assert all(row[1][2:] == row[2][2:] == row[3][2:] for row in refs), refs
    t.tap('#halt')
    t.evaluate('window.noVoice=true')
    t.select_option('#language','ko')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#subtitle').textContent.length>0")
    assert '귀' in t.inner_text('#subtitle') and not t.inner_text('#notice')
    t.tap('#speak')
    before=t.inner_text('#subtitle')
    t.wait_for_timeout(1600)
    assert before==t.inner_text('#subtitle')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#folio').textContent==='3 / 4'")
    t.tap('#halt')
    t.reload(wait_until='domcontentloaded')
    assert t.input_value('#language')=='ko' and t.inner_text('#folio')=='3 / 4'
    t.tap('summary')
    t.fill('[name=child]','Mimi')
    t.select_option('#language','ja')
    assert t.input_value('[name=child]')=='Mimi'
    t.fill('[name=child]','Luna')
    t.fill('[name=feeling]','OK')
    t.tap('fieldset label:nth-of-type(2)')
    t.select_option('#language','en')
    assert t.input_value('[name=child]')=='Luna' and t.is_checked('[name=pal][value=小熊]')
    t.tap('[type=submit]')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#subtitle').textContent.includes('Bear')")
    text=t.evaluate("spoken.map(v=>v[1]).join(' ')")
    assert 'Luna' in text and 'OK' in text and 'Moon Rabbit' not in text,text
    assert t.inner_text('#folio')=='1 / 20'
    t.tap('#halt')
    t.evaluate('window.noVoice=true')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#subtitle').textContent.includes('Bear')")
    assert 'Luna' in t.title() and 'Moon Rabbit' not in t.text_content('#fullText')
    t.tap('#halt')
    t.tap('summary')
    t.tap('#forget')
    t.route('**/leads/ko/*.bin',lambda r:r.abort())
    t.route('**/night/ko/*.bin',lambda r:r.abort())
    t.select_option('#language','ko')
    t.tap('#speak')
    t.wait_for_function("document.querySelector('#notice').textContent.includes('자막')")
    t.wait_for_function("document.querySelector('#subtitle').textContent.length>0")
    first=t.inner_text('#subtitle')
    t.wait_for_function("first=>{const s=document.querySelector('#subtitle').textContent;return s && s!==first}",arg=first)
    assert not errors,errors
    print('PASS voice selection, switch, layout, captions, pause, reload, custom')
    b.close()
