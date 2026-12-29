"""Check on-device speech dispatch and recorded fallback with mobile touch input."""
from playwright.sync_api import sync_playwright
import os,shutil
base=os.getenv('PLAYBOX_URL','http://127.0.0.1:8461/vtuber-playbox/')
with sync_playwright() as w:
    b=w.chromium.launch(executable_path=shutil.which('chromium'),args=['--no-sandbox'])
    for local in (False,True):
        t=b.new_page(viewport=dict(width=375,height=812),is_mobile=True,has_touch=True)
        errors=[]
        t.on('pageerror',lambda e:errors.append(str(e)))
        t.add_init_script('''window.spoken=[];
          const voice={localService:true,lang:'zh-TW'};
          window.SpeechSynthesisUtterance=class{constructor(text){this.text=text}};
          Object.defineProperty(window,'speechSynthesis',{value:{
            getVoices:()=>VOICE_LIST,cancel(){},speak(v){
              if(v.voice!==voice)throw Error('voice');
              spoken.push(v.text);v.onstart();setTimeout(()=>v.onend?.({type:'end'}),150);
            }
          }})'''.replace('VOICE_LIST','[voice]' if local else '[]'))
        t.goto(base+'games/paper-bedtime/',wait_until='domcontentloaded')
        t.tap('summary')
        t.fill('[name=child]','  ')
        t.tap('[type=submit]')
        assert t.is_visible('#wizard')
        t.fill('[name=child]',' 小晴 ')
        t.select_option('[name=age]','7')
        t.fill('[name=feeling]','緊張')
        t.tap('fieldset label:nth-of-type(2)')
        t.tap('[type=submit]')
        assert '小晴' in t.title() and '小熊' in t.title()
        assert t.inner_text('#folio')=='1 / 20'
        assert all(s in t.text_content('#fullText') for s in ['小晴','7','緊張','小熊'])
        t.reload(wait_until='domcontentloaded')
        t.tap('#speak')
        t.wait_for_function("document.querySelector('#subtitle').textContent.includes('小熊')")
        if local:
            text=t.evaluate("spoken.join('')")
            assert '緊張' in text and '小晴' in text and '月兔' not in text,text
        else:
            assert not t.evaluate('spoken')
        t.tap('#halt')
        for page in range(20):
            if page:t.tap('#next')
            assert t.locator('[data-actor=bear]').count()
            assert not t.locator('[data-actor=rabbit]').count()
            assert all(s not in t.text_content('#fullText') for s in ['小米','月兔'])
            assert all(s in t.inner_text('h1') for s in ['小晴','小熊'])
            assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        t.tap('summary')
        t.tap('#original')
        assert t.is_hidden('#guide') and '小米' in t.inner_text('#line')
        assert not errors,errors
        print('PASS custom',local,flush=True)
        t.close()
    b.close()
