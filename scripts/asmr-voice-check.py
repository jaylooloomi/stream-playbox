"""Chromium checks for in-memory narration, using a project sound as a fixture."""
from pathlib import Path
import sys
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--disable-webgl'])
    page = browser.new_page(viewport={'width':320,'height':568})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request',lambda r: errors.append(r.method) if r.method!='GET' else None)
    page.set_default_timeout(6000)
    page.add_init_script("""window.calls=[]
    Object.defineProperty(window,'speechSynthesis',{value:{
      getVoices:()=>[{lang:'zh-CN',localService:true},{lang:'zh-TW',localService:true}],
      speak:u=>calls.push(u.voice.lang), cancel:()=>calls.push('cancel')
    }})
    window.SpeechSynthesisUtterance=class {}
    const begin=AudioBufferSourceNode.prototype.start
    AudioBufferSourceNode.prototype.start=function(...args){
      if(!this.loop)calls.push('recording')
      return begin.apply(this,args)
    }""")
    page.goto(sys.argv[1]+'?sound=29')
    page.click('#play')
    page.wait_for_function("calls.includes('zh-TW')")
    page.eval_on_selector('#vol',"e=>{e.value=25;e.dispatchEvent(new Event('input'))}")
    assert page.evaluate("calls.at(-1)")=='cancel'
    page.click('#tune')
    assert page.eval_on_selector('#settings','e=>e.scrollWidth<=e.clientWidth')
    page.set_input_files('#clipFile',Path('games/asmr/brush.mp3'))
    page.wait_for_function("calls.includes('recording')")
    assert '本機錄音' in page.inner_text('#clipStatus')
    page.set_input_files('#clipFile',{'name':'broken.wav','mimeType':'audio/wav','buffer':b'bad'})
    page.wait_for_function("document.querySelector('#clipStatus').textContent.includes('讀取失敗')")
    assert page.is_visible('#forgetClip')
    page.click('#listen')
    page.click('#listen')
    page.wait_for_function("calls.filter(x=>x==='recording').length===2")
    page.click('#forgetClip')
    page.wait_for_function("calls.at(-1)==='zh-TW'")
    page.set_input_files('#clipFile',Path('games/asmr/brush.mp3'))
    page.wait_for_function("calls.at(-1)==='recording'")
    page.reload()
    page.click('#tune')
    assert not page.is_visible('#forgetClip')
    assert not errors,errors
    print('narration passed')
    browser.close()
