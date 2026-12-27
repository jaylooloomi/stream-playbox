from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
with sync_playwright() as pw:
    b=pw.chromium.launch(args=['--enable-unsafe-swiftshader'])
    p=b.new_page(viewport={'width':390,'height':844},has_touch=True)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.set_default_timeout(8000)
    p.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    click=lambda id:p.locator('#'+id).click()
    click('auto')
    click('options')
    click('next')
    if '--zoom' in sys.argv:
        p.locator('#zoom').tap()
        p.wait_for_timeout(1000)
    def shot(name):
        if '--screenshots' in sys.argv:p.screenshot(path=name+'.jpg')
    p.wait_for_timeout(400)
    shot('hud')
    click('mapOpen')
    shot('port')
    assert p.locator('.pin').count()==6
    score=p.locator('#score').inner_text()
    p.wait_for_timeout(850)
    assert p.locator('#score').inner_text()==score
    assert p.locator('.site').evaluate_all("els=>els.every(e=>e.clientHeight<=42)")
    target=p.locator('.pin').nth(4)
    target.click()
    for i in range(15):
        p.wait_for_timeout(900)
        p.keyboard.press("m")
        marker=p.locator('#marker').bounding_box()
        pin=target.bounding_box()
        if 'lit' in target.get_attribute('class') and abs(marker['y']+marker['height']/2-pin['y']-pin['height']/2)<5:
            break
        click('closeGuide')
    else:
        raise AssertionError('did not arrive at the selected lamp')
    assert marker['y']>p.locator('#channel').bounding_box()['y']
    shift = p.locator('#marker').evaluate("""e =>
        new DOMMatrix(getComputedStyle(e,'::before').transform).m42""")
    assert abs(shift) >= 20, "Player diamond obscures the lit lamp"
    print(p.locator('#score').inner_text(),target.get_attribute('aria-label'))
    click('tipsTab')
    assert p.locator('#auto').inner_text()=='自動巡遊'
    p.locator('#watch').tap()
    assert not p.locator('footer').is_visible()
    before=p.locator('#score').text_content()
    p.wait_for_function("old => document.querySelector('#score').textContent !== old",arg=before,timeout=30000)
    p.touchscreen.tap(160,300)
    assert p.locator('footer').is_visible()
    assert p.locator('#auto').inner_text()=='自由探索'
    if '--zoom' in sys.argv:
        assert p.locator('#zoom').inner_text()=='回到遠景'
        p.locator('#zoom').tap()
        p.wait_for_timeout(1000)
        assert p.locator('#zoom').inner_text()=='放大字元'
    p.touchscreen.tap(160,500)
    assert p.locator('#auto').inner_text()=='自動巡遊'
    p.keyboard.press('h')
    p.touchscreen.tap(160,300)
    assert p.locator('#auto').inner_text()=='自動巡遊'
    for w,h in [(320,568),(667,375),(844,390),(1280,720)]:
        p.set_viewport_size({'width':w,'height':h})
        p.wait_for_timeout(350)
        shot('hud'+str(w))
        assert p.evaluate('document.documentElement.scrollWidth <= innerWidth')
    # Force the rightmost tail position without waiting for a particular seed.
    p.set_viewport_size({'width':320,'height':568})
    p.wait_for_timeout(350)
    assert p.evaluate("""() => {
        const star = document.querySelector('#shootingStar').cloneNode(true);
        star.hidden = false;
        star.className = 'left';
        star.style.transform = 'translate3d(85vw, 35vh, 0) translate(-50%, -50%)';
        document.body.append(star);
        const fits = document.documentElement.scrollWidth <= innerWidth;
        star.remove();
        return fits;
    }""")
    assert not errors,errors
    print('PASS')
    b.close()
