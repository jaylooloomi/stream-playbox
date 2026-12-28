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
    host.click('#echo')
    host.click('#compose')
    host.keyboard.press('1')
    host.keyboard.press('1')
    assert '換一顆' in host.inner_text('#hint')
    host.click('#compose')
    assert room in host.inner_text('#room')
    host.click('#compose')
    for key in '1234513':
        host.keyboard.press(key)
    host.click('#invite')
    assert host.is_disabled('#echo')
    host.keyboard.press('2')
    host.click('#echo')
    custom = host.inner_text('#room').split()[-1]
    assert custom == '73-19172'
    guest.click('#open')
    guest.fill('#search',custom)
    guest.click('.joinRoom')
    guest.wait_for_timeout(450)
    for length in range(3,8):
        guest.evaluate('notes.length=0')
        guest.click('#echo')
        guest.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')")
        pattern = '1234512'[:length]
        assert guest.evaluate('notes.join("")') == pattern
        for key in pattern:
            guest.keyboard.press(key)
        guest.wait_for_timeout(450)
    assert '五關全過' in guest.inner_text('#hint')
    print(custom,'custom five rounds passed')
    host.evaluate('''Object.defineProperty(navigator,'clipboard',{value:{
      writeText:async text=>{window.copied=text}
    }})''')
    host.click('#compose')
    host.keyboard.press('1')
    host.click('#rest')
    for key in '23451':
        host.keyboard.press(key)
    host.click('#rest')
    host.keyboard.press('2')
    draft=host.inner_text('#hint')
    host.click('#rest')
    assert host.is_disabled('#echo') and host.is_disabled('#invite')
    host.wait_for_timeout(500)
    host.click('#rest')
    assert host.inner_text('#hint') == draft
    host.click('#invite')
    host.keyboard.press('3')
    host.click('#invite')
    host.click('#rest')
    host.keyboard.press('2')
    assert host.inner_text('#hint') == draft
    host.wait_for_timeout(450)
    host.evaluate('notes.length=0')
    host.click('#rest')
    host.keyboard.press('5')
    host.wait_for_selector('#echo:enabled')
    assert host.evaluate('notes.join("")')=='1234512'
    assert host.inner_text('#hint') == draft
    print('Preview and correction passed')
    host.click('#echo')
    host.click('#invite')
    link=host.evaluate('window.copied')
    assert link.endswith('sound=73&echo=19172&rests=33'),link
    guest.click('#open')
    guest.fill('#search','73-19172-33')
    guest.click('.joinRoom')
    host.goto(link)
    for page in (host,guest):
        assert '73-19172-33' in page.inner_text('#room')
        page.evaluate('''() => {
          window.beats=[]
          new MutationObserver(records=>{
            for(const r of records) if(r.target.classList.contains('lit'))
              beats.push(performance.now())
          }).observe(document.querySelector('#pads'),{subtree:true,attributes:true,attributeFilter:['class']})
        }''')
        page.click('#echo')
    for page in (host,guest):
        page.wait_for_function("beats.length>=3")
        gaps = page.evaluate('beats.slice(1).map((t,i)=>Math.round(t-beats[i]))')
        print('gaps',gaps)
        assert 1250<gaps[0]<1900 and 550<gaps[1]<1200
    host.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')")
    host.keyboard.press('1')
    host.wait_for_timeout(250)
    host.keyboard.press('2')
    host.wait_for_timeout(650)
    host.keyboard.press('3')
    assert '第2下稍等一下' in host.inner_text('#hint')
    assert '全對' in host.inner_text('#hint')
    host.click('#compose')
    host.wait_for_function("document.querySelector('#hint').textContent.startsWith('換你敲')")
    host.keyboard.press('1')
    host.wait_for_timeout(1400)
    host.keyboard.press('2')
    host.wait_for_timeout(700)
    host.keyboard.press('3')
    assert '節奏吻合' in host.inner_text('#hint')
    assert '4' in host.inner_text('#echo')
    print('Practice round passed')
    # A shared room must never be silently replaced by a local draft.
    host.goto(sys.argv[1]+'?sound=73')
    host.click('#compose')
    host.keyboard.press('1')
    host.keyboard.press('4')
    host.click('#rest')
    saved=host.inner_text('#hint')
    host.click('#play')
    assert host.inner_text('#compose')=='續編'
    host.click('#prev')
    assert host.inner_text('#compose')=='出題'
    host.click('#next')
    assert host.inner_text('#compose')=='續編'
    host.goto(link)
    host.reload()
    assert '73-19172-33' in host.inner_text('#room')
    assert host.inner_text('#echo')=='開始同題'
    assert host.inner_text('#compose')=='續編'
    host.click('#compose')
    assert host.inner_text('#hint')==saved
    assert host.get_attribute('#rest','aria-pressed')=='true'
    host.click('#compose')
    host.reload()
    assert host.inner_text('#compose')=='出題'
    assert '73-19172-33' in host.inner_text('#room')
    print('Draft recovery passed')
    browser.close()
