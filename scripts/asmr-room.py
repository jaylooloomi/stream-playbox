from playwright.sync_api import sync_playwright
import sys

def observe(page):
    page.evaluate('''() => {
      window.notes=[]
      new MutationObserver(records=>{
        for(const r of records) if(r.target.classList.contains('lit'))
          notes.push(r.target.textContent)
      }).observe(document.querySelector('#pads'),{subtree:true,attributes:true,attributeFilter:['class']})
    }''')

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    host = browser.new_page(viewport={'width':320,'height':568})
    guest = browser.new_page(viewport={'width':568,'height':320})
    for page in (host,guest):
        page.set_default_timeout(9000)
    host.goto(sys.argv[1]+'?sound=73&echo=422')
    guest.goto(sys.argv[1])
    room = host.inner_text('#room').split()[-1]
    assert room=='73-00422'
    guest.click('#open')
    guest.fill('#search',room.replace('-',''))
    guest.click('.joinRoom')
    assert guest.inner_text('#play')=='▶'
    assert guest.inner_text('#title')==host.inner_text('#title')
    assert guest.inner_text('#room')==host.inner_text('#room')
    assert guest.evaluate('''() => {
      const r=document.querySelector('#room').getBoundingClientRect()
      return ['hint','pads','echo','invite','title','meta'].every(id=>{
        const b=document.getElementById(id).getBoundingClientRect()
        return r.bottom<=b.top||r.right<=b.left||r.left>=b.right||r.top>=b.bottom
      })
    }''')
    guest.click('#echo')
    guest.click('#echo')
    assert room in guest.inner_text('#room')
    guest.wait_for_timeout(500)
    for page in (host,guest):
        observe(page)
        page.click('#echo')
    for page in (host,guest):
        page.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')")
    keys = host.evaluate('notes.join("")')
    assert len(keys)==3 and guest.evaluate('notes.join("")')==keys
    for key in keys:
        guest.keyboard.press(key)
    assert '全對' in guest.inner_text('#hint')
    print(room,keys,'passed')
    browser.close()
