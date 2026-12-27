"""Verify visible clues and replay both challenge types on a second page."""
import sys
from playwright.sync_api import sync_playwright

def play(page):
    deck=[]
    for i in range(5):
        options=page.locator('#choices button').all_inner_texts()
        assert len(options)==3 and len(set(options))==3,options
        assert page.inner_text('#title')=='聽見了什麼？'
        assert page.locator('#echoTools:visible,#pads:visible,#tune:visible,#reform:visible,#layers:visible,#star:visible').count()==0
        assert page.locator('#choices button').evaluate_all("els=>els.every(el=>!el.classList.contains('on'))")
        page.wait_for_selector('#choices button:enabled')
        page.keyboard.press(str(1+i%3))
        answer=page.inner_text('#title')
        assert answer in options,answer
        pick=options[i%3]
        assert page.is_visible('#comparePick')==(pick!=answer)
        if pick!=answer:
            score=page.inner_text('#meta')
            page.click('#comparePick')
            page.wait_for_timeout(350)
            page.wait_for_function('hasSignal()')
            assert pick.split(' · ')[1] in page.inner_text('#hint')
            assert page.inner_text('#play')=='Ⅱ'
            page.click('#comparePick')
            page.wait_for_timeout(350)
            page.wait_for_function('hasSignal()')
            assert answer.split(' · ')[1] in page.inner_text('#title')
            assert page.inner_text('#meta')==score
        deck.append((options,answer))
        page.click('#advance')
    assert page.locator('#recap button').count()==5
    for i,(options,answer) in enumerate(deck):
        page.locator('#recap button').nth(i).click()
        pick=options[i%3]
        assert page.is_visible('#comparePick')==(pick!=answer)
        if pick!=answer:
            page.click('#comparePick')
            page.wait_for_timeout(350)
            page.wait_for_function('hasSignal()')
            assert pick.split(' · ')[1] in page.inner_text('#hint')
            page.click('#comparePick')
            page.wait_for_timeout(350)
            page.wait_for_function('hasSignal()')
            assert answer.split(' · ')[1] in page.inner_text('#hint')
            break
    return deck

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    context=browser.new_context(permissions=['clipboard-write','clipboard-read'])
    context.set_default_timeout(6000)
    context.add_init_script("""
      const meter = AudioContext.prototype.createAnalyser
      AudioContext.prototype.createAnalyser = function(...args) {
        window.probe=meter.apply(this,args)
        return probe
      }
      window.hasSignal=()=>{
        if(!window.probe)return false
        const samples=new Float32Array(probe.fftSize)
        probe.getFloatTimeDomainData(samples)
        return samples.some(x=>Math.abs(x)>0.0001)
      }
    """)
    page=context.new_page()
    page.goto(sys.argv[1]+'?sound=66')
    page.click('#quiz')
    for mode in ['每日挑戰','自由練習']:
        if mode=='自由練習':
            page.get_by_text('再玩五題',exact=True).click()
        assert mode in page.inner_text('#meta')
        expected=play(page)
        page.get_by_text('複製戰績',exact=True).click()
        page.wait_for_function("document.querySelector('#hint').textContent.includes('已複製')")
        link=page.evaluate('navigator.clipboard.readText()').split()[-1]
        assert link.startswith(sys.argv[1]+'#five='),link
        guest=context.new_page()
        guest.set_viewport_size({'width':320,'height':568})
        guest.goto(link)
        guest.click('#quiz')
        assert '同題挑戰' in guest.inner_text('#meta')
        actual=play(guest)
        assert actual==expected,(actual,expected)
        print(mode,link,actual[2][0])
        guest.close()
    page.click('#quiz')
    assert page.inner_text('#title')=='玻璃'
    browser.close()
