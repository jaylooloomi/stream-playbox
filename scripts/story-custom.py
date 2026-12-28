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
        assert all(s in t.inner_text('#guide') for s in ['小晴','7','緊張','小熊'])
        t.reload(wait_until='domcontentloaded')
        t.tap('#speak')
        if local:
            t.wait_for_function("document.querySelector('#speak').textContent.includes('重播')")
            text=t.evaluate("spoken.join('')")
            assert '小熊' in text and '圓耳朵' in text and '小晴' in text and '月兔' not in text,text
        else:
            t.wait_for_function("document.querySelector('#subtitle').textContent.length>0")
            assert '曉伊朗讀原作' in t.inner_text('#notice')
            t.tap('#halt')
            for page in range(4):
                if page:t.tap('#next')
                assert t.locator('[data-actor=bear]').count()
                assert '月兔' not in t.inner_text('#line')
                assert all(s in t.inner_text('#guide') for s in ['小晴','小熊'])
                assert t.evaluate('document.documentElement.scrollWidth<=innerWidth')
        t.tap('summary')
        t.tap('#original')
        assert t.is_hidden('#guide') and '小米' in t.inner_text('#line')
        assert not errors,errors
        print('PASS custom',local,flush=True)
        t.close()
    b.close()
