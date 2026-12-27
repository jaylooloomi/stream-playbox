"""Check the ASMR entry after building with VITE_BASE_PATH=/vtuber-playbox/."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

class Site(SimpleHTTPRequestHandler):
    def __init__(self,*args,**kwargs):
        super().__init__(*args,directory='dist',**kwargs)
    def translate_path(self,path):
        return super().translate_path(path.removeprefix('/vtuber-playbox'))
    def log_message(self,*args):
        pass

def verify(browser,base):
    page=browser.new_page(viewport={'width':320,'height':568},locale='zh-TW')
    page.set_default_timeout(8000)
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(base)
    for game in ['asmr','sugar-sand']:
        card=page.locator('[data-game-id="'+game+'"] .card-main-link')
        href=urljoin(base,card.get_attribute('href'))
        assert href.startswith(base+'games/'+game+'/'),href
        assert page.request.get(href).ok
    page.click('[data-howto="asmr"]')
    assert page.locator('#howto-card li').count()==3
    page.keyboard.press('Escape')
    page.click('[data-game-id="asmr"] .card-main-link')
    page.wait_for_url(base+'games/asmr/')
    for w,h in [(320,568),(360,640),(568,320),(768,660),(1024,720),(1440,900)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.eval_on_selector('#sandbox','''el=>{
          const r=el.getBoundingClientRect()
          return r.bottom<=document.querySelector('footer').getBoundingClientRect().top &&
            document.elementFromPoint(r.x+r.width/2,r.y+r.height/2)===el
        }'''),(w,h)
    for w,h in [(1280,720),(1366,768)]:
        page.set_viewport_size({'width':w,'height':h})
        assert page.evaluate('''()=>{
          const box=s=>document.querySelector(s).getBoundingClientRect()
          const a=box('#starters'),hint=box('#hint')
          return a.top>=hint.bottom && a.bottom<=box('footer').top &&
            Math.abs(a.x+a.width/2-innerWidth/2)<2
        }'''),(w,h)
    for hint in ['滑過星環','挑一個玩法']:
        page.click('#play')
        assert page.inner_text('#hint').startswith(hint),page.inner_text('#hint')
    page.set_viewport_size({'width':320,'height':568})
    page.click('#sandbox')
    assert page.locator('.explore').is_visible()
    assert page.locator('.activity').count()==60
    page.get_by_text('✦ 互動',exact=True).click()
    assert page.locator('.shortcuts button:not(.explore)').count()==13
    for opened in range(13):
        assert page.locator('.shortcuts .visited').count()==opened
        assert page.eval_on_selector('#list','el=>el.scrollWidth<=el.clientWidth')
        page.click('.explore')
        page.click('#open')
    assert page.locator('.shortcuts .visited').count()==13
    page.reload()
    page.click('#open')
    page.get_by_text('✦ 互動',exact=True).click()
    assert page.locator('.shortcuts .visited').count()==13
    for name,count in [('滾輪',1),('打字',1),('翻頁',1),('揉捏回彈',1),('按鍵互動',2),('紙張互動',3),('星盤繪畫',5),('捏肉球',1),('一筆',2),('尋星',4),('拂塵',8),('大口吃',8),('揉開結',7),('跟敲',8),('霧窗',3),('波紋',8)]:
        page.fill('#search',name)
        assert page.locator('.pick').count()==count,name
        assert page.eval_on_selector('#list','el=>el.scrollWidth<=el.clientWidth')
    page.fill('#search','跟敲')
    page.locator('.pick').first.click()
    page.wait_for_selector('#echo')
    page.click('header a')
    page.wait_for_url(base)
    assert not errors,errors
    browser.close()

with ThreadingHTTPServer(('127.0.0.1',0),Site) as server:
    Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as pw:
            verify(pw.chromium.launch(args=['--disable-webgl']),f'http://127.0.0.1:{server.server_port}/vtuber-playbox/')
            print('Pages portal passed')
    finally:
        server.shutdown()
