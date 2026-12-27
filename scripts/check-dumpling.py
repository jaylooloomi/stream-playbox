"""Optional Chromium smoke test. Run npm run build first, then use Python Playwright."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright

def check(browser, url):
    page = browser.new_page(viewport={"width": 640, "height": 440}, has_touch=True)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url + "?quality=low&order=123456#pace=222222222222")
    page.wait_for_selector("#guide:visible")
    assert page.inner_text("#goalScore") == "目標 1200"
    assert page.is_visible("#scoreKey")
    assert page.evaluate("""() => {
        const [perfect, good] = document.querySelectorAll('#scoreKey i');
        const track = document.querySelector('#guideTrack');
        return getComputedStyle(perfect).backgroundColor === getComputedStyle(track, '::after').backgroundColor &&
            getComputedStyle(good).backgroundColor === getComputedStyle(track, '::before').backgroundColor &&
            perfect.offsetHeight > good.offsetHeight;
    }""")
    # Native dialog focus restoration must not turn the next Space into
    # a second click on the music launcher.
    page.keyboard.press("Tab")
    assert page.evaluate("document.activeElement.id") == "sound"
    page.keyboard.press("Enter")
    page.wait_for_selector("#mixer[open]")
    page.keyboard.press("Escape")
    page.wait_for_selector("#tap:focus")
    assert page.locator('#stages [data-state="done"]').count() == 0
    # Exercise both clipboard paths without changing the tester's clipboard.
    page.evaluate("""() => Object.defineProperty(navigator, 'clipboard', {
      value: {writeText: async text => {
        if (window.denyCopy) throw new DOMException('Denied', 'NotAllowedError')
        window.copied = text
      }}
    }) && true""")
    expected = url + "?order=123456#pace=222222222222"
    assert page.inner_text("#ticketCode") == "#123456"
    assert page.inner_text("#copyLabel") == "轉傳 1200 分挑戰"
    page.click("#copy")
    page.wait_for_function("() => !!window.copied")
    assert page.evaluate("window.copied") == expected
    assert page.inner_text("#ticketCode") == "#123456"
    assert page.inner_text("#copyLabel") == "已複製 1200 分挑戰"
    page.evaluate("window.denyCopy = true")
    for width, height in [(320, 568), (568, 320)]:
        page.set_viewport_size({"width": width, "height": height})
        page.click("#copy")
        page.wait_for_selector("#shareDialog[open]")
        assert page.inner_text("#shareTitle") == "目標 1200 分"
        field = page.locator("#shareLink")
        assert field.input_value() == expected
        assert field.evaluate("""el => {
          const style = getComputedStyle(el);
          return style.userSelect === 'text' && style.webkitTouchCallout !== 'none';
        }""")
        assert field.evaluate("el => el.selectionStart === 0 && el.selectionEnd === el.value.length")
        field.tap()
        page.wait_for_timeout(400)
        assert field.evaluate("el => el.selectionStart === 0 && el.selectionEnd === el.value.length")
        # Exercise the copy command but cancel its default clipboard write.
        field.evaluate("""el => {
          window.selectedLink = null;
          el.addEventListener('copy', event => {
            event.preventDefault();
            window.selectedLink = el.value.slice(el.selectionStart, el.selectionEnd);
          }, {once: true});
        }""")
        page.keyboard.press("ControlOrMeta+c")
        assert page.evaluate("window.selectedLink") == expected
        assert page.locator("#shareDialog").evaluate(
            "el => el.scrollWidth <= el.clientWidth && el.scrollHeight <= el.clientHeight")
        position = page.get_attribute("#guide", "style")
        page.keyboard.press("Space")
        page.wait_for_timeout(200)
        assert position == page.get_attribute("#guide", "style")
        if width == 320:
            page.keyboard.press("Escape")
        else:
            page.click("#shareDialog button")
        page.wait_for_selector("#shareDialog", state="hidden")
        page.wait_for_function("old => document.querySelector('#guide').getAttribute('style') !== old", arg=position)
        assert page.locator('#stages [data-state="done"]').count() == 0
    page.set_viewport_size({"width": 640, "height": 440})
    page.keyboard.press("Space")
    page.wait_for_selector("#guide:visible")
    before = page.inner_text("#score")
    assert not page.is_visible("#scoreKey")
    page.goto(url + "?quality=low&order=123456#pace=000000000000")
    page.wait_for_function("() => document.querySelector('#goalScore').textContent === '目標 240'")
    assert page.inner_text("#copyLabel") == "轉傳 240 分挑戰"
    assert page.inner_text("#score") == before
    assert page.locator('#stages [data-state="done"]').count() == 1
    page.go_back()
    page.wait_for_function("() => document.querySelector('#goalScore').textContent === '目標 1200'")
    assert page.inner_text("#score") == before
    page.mouse.move(225, 230)
    page.mouse.down()
    page.mouse.move(278, 230)
    assert page.is_disabled("#tap")

    # Simulate the browser's hidden flag; Playwright sometimes keeps tabs visible.
    page.evaluate("""() => {
      Object.defineProperty(document,'hidden',{value:true,configurable:true});
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.mouse.up()
    assert page.is_enabled("#tap")
    position = page.get_attribute("#guide", "style")
    page.wait_for_timeout(300)
    assert page.get_attribute("#guide", "style") == position
    page.evaluate("""() => {
      delete document.hidden;
      document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function("old => document.querySelector('#guide').getAttribute('style') !== old", arg=position)
    assert page.inner_text("#score") == before

    # Lose the real WebGL context while waiting for the second action.
    page.evaluate("""() => {
      const gl = document.querySelector('canvas').getContext('webgl2');
      window.ext = gl.getExtension('WEBGL_lose_context');
      ext.loseContext();
    }""")
    page.wait_for_selector("#graphics:visible")
    page.wait_for_timeout(300)
    page.evaluate("window.ext.restoreContext()")
    page.wait_for_selector("#graphics", state="hidden")
    assert page.inner_text("#score") == before
    page.keyboard.press("Space")
    page.wait_for_selector("#guide:visible")
    assert page.inner_text("#score") != before
    assert page.locator('#stages [data-state="done"]').count() == 2
    for width, height in [(320, 480), (320, 568), (390, 844), (421, 320),
                          (480, 320), (568, 320), (570, 511), (844, 390), (1280, 800)]:
        page.set_viewport_size({"width": width, "height": height})
        # Both score bands must agree with the actual hit test. The raised
        # inner band must remain distinguishable without relying on hue.
        assert page.locator("#guideTrack").evaluate("""track => {
          const good = getComputedStyle(track, '::before');
          const perfect = getComputedStyle(track, '::after');
          const width = track.getBoundingClientRect().width;
          const px = parseFloat;
          const center = px(good.getPropertyValue('--target')) / 100 * width;
          return Math.abs(px(good.width) - width * .28) < .1 &&
            Math.abs(px(perfect.width) - width * .12) < .1 &&
            Math.abs(px(good.left) - center) < .1 &&
            Math.abs(px(perfect.left) - center) < .1 &&
            px(good.height) < px(perfect.height) &&
            px(perfect.height) < track.querySelector('span').offsetHeight;
        }"""), (width, height)
        # Measure longest labels without touching the live run or its scores.
        assert page.locator("#panel").evaluate("""panel => {
          const probe = panel.cloneNode(true);
          probe.style.visibility = 'hidden';
          document.body.append(probe);
          const score = probe.querySelector('#score');
          score.textContent = '1100 分  11 連擊';
          const steps = probe.querySelector('#stages');
          steps.children[0].textContent = '放餡 +100';
          steps.children[1].textContent = '捏褶 +100';
          const button = probe.querySelector('#tap');
          const fits = score.offsetWidth <= score.parentElement.clientWidth &&
            steps.offsetHeight <= 26 && button.offsetHeight >= 44 &&
            button.scrollWidth <= button.clientWidth && probe.scrollWidth <= probe.clientWidth;
          probe.remove();
          return fits;
        }"""), (width, height)
        assert page.locator("#pace").evaluate("""el => el.scrollWidth <= el.clientWidth &&
            [...el.children].every(child => child.offsetHeight <= 24)"""), width
        guide = page.locator("#guide").bounding_box()
        tap = page.locator("#tap").bounding_box()
        for box in (guide, tap):
            assert box and 0 <= box["x"] <= width - box["width"], (width, box)
            assert 0 <= box["y"] <= height - box["height"], (height, box)
        assert guide["y"] + guide["height"] <= tap["y"], (width, guide, tap)
    # Releasing beyond the captured canvas must not consume a seal.
    page.mouse.move(550, 490)
    page.mouse.down()
    assert page.evaluate("guideCursor.getAnimations().length") == 1
    page.mouse.move(-24, 200)
    page.wait_for_timeout(130)
    page.mouse.up()
    assert page.locator('#stages [data-state="done"]').count() == 2
    assert page.evaluate("guideCursor.getAnimations().length") == 0
    assert page.is_enabled("#tap")
    # On the first seal, interrupt a hold. A retry must start from zero.
    page.mouse.move(550, 490)
    page.mouse.down()
    assert page.evaluate("guideCursor.getAnimations().length") == 1
    page.evaluate("window.dispatchEvent(new Event('blur'))")
    page.mouse.up()
    assert page.evaluate("guideCursor.getAnimations().length") == 0
    assert page.locator('#stages [data-state="done"]').count() == 2

    # Replay the measured 637.7 ms hold independently of frame scheduling.
    page.evaluate("""() => {
      const down=e=>{
        window.startedAt=e.timeStamp;
        window.removeEventListener('pointerdown',down,true);
      };
      window.addEventListener('pointerdown',down,true);
      window.addEventListener('pointerup',e=>{
        Object.defineProperty(e,'timeStamp',{value:window.startedAt+637.7});
      },{once:true,capture:true});
    }""")
    page.mouse.down()
    page.mouse.up()
    assert page.inner_text("#stages span:last-child").endswith("+100")
    assert page.evaluate("guideCursor.getAnimations().length") == 0
    assert not errors, errors
    page.close()

    # Pause the live table, switch to a challenge and restore the same frame.
    auto = browser.new_page(viewport={"width": 960, "height": 600})
    auto.on("pageerror", lambda exc: errors.append(str(exc)))
    # Keep pixels readable after presentation in this test page only.
    auto.add_init_script("""const original = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type, options) {
        if (type === 'webgl2') options = {...options, preserveDrawingBuffer: true};
        return original.call(this, type, options);
      };""")
    # Without this the buffer is cleared after compositing, and comparing two
    # reads only proves that black equals black.
    auto.add_init_script("""
      const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function (type, options) {
        return get.call(this, type, type === 'webgl2' ? {...options, preserveDrawingBuffer: true} : options);
      };
      window.framePixels = () => {
        const source = document.querySelector('canvas'), copy = document.createElement('canvas');
        copy.width = source.width; copy.height = source.height;
        const ctx = copy.getContext('2d');
        ctx.drawImage(source, 0, 0);
        return ctx.getImageData(0, 0, copy.width, copy.height).data;
      };
      window.keepFrame = () => {
        window.kept = framePixels();
        return kept.reduce((sum, v, i) => i % 4 === 3 ? sum : sum + v, 0) / (kept.length * .75);
      };
      window.frameDrift = () => framePixels().reduce((count, v, i) => count + (Math.abs(v - kept[i]) > 2), 0);
    """)
    auto.goto(url + "?quality=low")
    auto.wait_for_selector("#dish:not(:empty)")
    auto.click("#pause")
    auto.wait_for_selector('#pause[aria-pressed="true"]')
    label = auto.inner_text("#dish")
    auto.mouse.move(0, 0)
    def same_frame():
        # Rebuilt shadows round differently on a handful of edge pixels. Lost
        # flour or a shifted dumpling changes thousands of the 1.7M channels.
        return auto.evaluate("frameDrift()") <= 90
    assert auto.evaluate("keepFrame()") > 20, "Captured an empty canvas"
    assert auto.inner_text("#join") == "輸入題號"
    auto.click("#join")
    auto.fill("#orderCode", "12345")
    auto.keyboard.press("Enter")
    assert auto.inner_text("#joinError").startswith("請輸入六位數")
    auto.keyboard.press("Escape")
    assert same_frame()
    for raw, code in [("＃ｒ００１２３４", "R001234"), ("000007", "000007")]:
        auto.click("#join")
        auto.fill("#orderCode", raw)
        auto.keyboard.press("Enter")
        auto.wait_for_selector("#guide:visible")
        assert auto.inner_text("#ticketCode") == "#" + code
        assert auto.inner_text("#copyLabel") == "複製同題連結"
        auto.keyboard.press("Space")
        assert auto.locator('#stages [data-state="done"]').count() == 1
        auto.keyboard.press("Escape")
        auto.wait_for_selector('#pause[aria-pressed="true"]')
        assert same_frame()
    auto.click("#play")
    auto.wait_for_selector("#guide:visible")
    assert not same_frame(), "Challenge must render a different frame"
    auto.keyboard.press("Escape")
    auto.wait_for_selector('#pause[aria-pressed="true"]')
    auto.mouse.move(0, 0)
    assert auto.inner_text("#dish") == label
    assert same_frame(), "Paused scene changed"
    assert not errors, errors
    auto.close()

    disabled = browser.new_page()
    disabled.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args){
        return type === 'webgl2' ? null : get.call(this,type,...args)
      };""")
    disabled.goto(url)
    disabled.wait_for_selector("#preview:visible")
    link = disabled.eval_on_selector("#preview", "a => a.href")
    response = disabled.request.get(link)
    assert response.ok and response.headers["content-type"] == "video/mp4"
    disabled.close()

    lobby = browser.new_page(viewport={"width": 320, "height": 568})
    lobby.goto(url + "../../")
    card = lobby.locator('[data-game-id="dumpling"]')
    card.locator(".card-cover").click()
    lobby.wait_for_selector("#play:visible")
    assert lobby.url == url and not lobby.is_visible("#guide")
    lobby.goto(url + "../../")
    card.locator(".btn-play").click()
    lobby.wait_for_selector("#guide:visible")
    assert lobby.url == url + "?order=R100761"
    lobby.click("#exit")
    lobby.wait_for_selector("#play:visible")
    lobby.goto(url + "../../")
    lobby.click('[data-howto="dumpling"]')
    video = lobby.locator(".howto-demo video")
    assert video.evaluate("v => v.src") == link
    video.evaluate("v => { v.muted = true; return v.play() }")
    assert abs(video.evaluate("v => v.duration") - 24) < 0.1
    assert video.evaluate("v => [v.videoWidth, v.videoHeight]") == [1152, 648]
    lobby.click("#howto-close-btn")
    assert video.evaluate("v => v.paused")
    lobby.click('[data-howto="dumpling"]')
    assert lobby.locator("#howto-card").evaluate("e => e.scrollWidth <= e.clientWidth")
    lobby.click('.howto-demo a[href$="?join=1"]')
    lobby.wait_for_selector("#joinDialog[open]")
    lobby.fill("#orderCode", "#R001234")
    lobby.keyboard.press("Enter")
    lobby.wait_for_selector("#guide:visible")
    assert lobby.inner_text("#ticketCode") == "#R001234"
    lobby.goto(url + "../../")
    lobby.click('[data-howto="dumpling"]')
    lobby.click('.howto-demo a[href$="?order=R100761"]')
    lobby.wait_for_selector("#guide:visible")
    assert lobby.url == url + "?order=R100761"
    assert "菠菜鮮蝦・月牙" in lobby.inner_text("#dish")
    button = lobby.locator("#tap")
    button.hover()
    lobby.mouse.down()
    done = lobby.locator('#stages [data-state="done"]')
    assert done.count() == 1, "Button must score at press, like Space"
    lobby.wait_for_selector("#guide:visible")
    assert not lobby.is_visible("#landing")
    lobby.mouse.up()
    assert done.count() == 1, "Release must not score the next step"
    assert button.evaluate("""el => {
        const track = document.querySelector('#guideTrack');
        const echo = document.querySelector('#landing');
        const bounds = track.getBoundingClientRect();
        const x = track.firstElementChild.getBoundingClientRect().left;
        const target = getComputedStyle(track, '::after').left;
        el.click();
        const frozen = echo.getBoundingClientRect();
        return frozen.width > 0 && frozen.width === bounds.width &&
            Math.abs(frozen.top - bounds.top) < 1 &&
            Math.abs(echo.firstElementChild.getBoundingClientRect().left - x) < 1 &&
            getComputedStyle(echo, '::after').left === target &&
            el.disabled && track.offsetWidth === 0;
    }""")
    assert done.count() == 2, "Non-pointer activation must still work"
    lobby.wait_for_selector("#guide:visible")
    assert not lobby.is_visible("#landing")
    lobby.click("#sound")
    lobby.wait_for_selector("#mixer[open]")
    lobby.keyboard.press("Enter")
    lobby.keyboard.press("Space")
    assert done.count() == 3 and not lobby.is_visible("#mixer")
    # The lobby invitation promises the same four recipes as the preview.
    for recipe in ("韭菜鮮肉・手搓圓餃", "紫薯芋泥・月牙", "南瓜玉米・福袋"):
        for _ in range(3):
            lobby.wait_for_selector("#guide:visible")
            assert recipe in lobby.inner_text("#dish")
            lobby.keyboard.press("Space")
            lobby.wait_for_selector("#guide", state="hidden")
    lobby.wait_for_selector("#receipt:visible")
    assert lobby.evaluate("document.activeElement.id") == "receipt"
    lobby.keyboard.press("Tab")
    assert lobby.evaluate("document.activeElement.id") == "openBook"
    lobby.keyboard.press("Enter")
    lobby.wait_for_selector("#album[open]")
    lobby.keyboard.press("Escape")
    lobby.wait_for_selector("#openBook:focus")
    lobby.click("#next")
    lobby.wait_for_selector("#guide:visible")
    # The featured plate omits scallop and mushroom.
    assert any(name in lobby.inner_text("#dish") for name in ("紅麴干貝", "竹炭香菇"))
    lobby.keyboard.press("Escape")
    lobby.wait_for_selector("#play:focus")
    lobby.click("#shuffle")
    lobby.wait_for_selector("#guide:visible")
    assert "菠菜鮮蝦" not in lobby.inner_text("#dish")
    assert not lobby.is_visible("#pace")
    lobby.click("#exit")
    lobby.click("#play")
    lobby.wait_for_selector("#guide:visible")
    assert "菠菜鮮蝦・月牙" in lobby.inner_text("#dish")
    lobby.close()

def check_live_order(browser, url):
    # Separate browser contexts. The viewer has only the visible ticket,
    # without the streamer's link, score target or stored progress.
    host = browser.new_page(viewport={"width": 320, "height": 568})
    viewer = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    host.goto(url + "?quality=low&order=R100761#pace=222222222222")
    host.wait_for_selector("#guide:visible")
    code = host.inner_text("#ticketCode")
    assert code == "#R100761"
    viewer.goto(url + "?quality=low")
    viewer.wait_for_selector("#dish:not(:empty)")
    viewer.click("#join")
    viewer.fill("#orderCode", code)
    viewer.keyboard.press("Enter")
    for step in range(12):
        for page in (host, viewer):
            page.wait_for_selector("#guide:visible")
            assert page.inner_text("#ticketCode") == code
        assert host.is_visible("#goalScore") and not viewer.is_visible("#goalScore")
        # From the chef's own piece on, that label follows each player's hits.
        shared = ("#dish", "#instruction") + (("#chef",) if step < 4 else ())
        for selector in shared:
            assert host.text_content(selector) == viewer.text_content(selector), (step, selector)
        target = "el => el.style.getPropertyValue('--target')"
        expected = host.eval_on_selector("#guide", target)
        assert expected and expected == viewer.eval_on_selector("#guide", target), step
        for page in (host, viewer):
            page.keyboard.press("Space")
            page.wait_for_selector("#guide", state="hidden")
    for page in (host, viewer):
        page.wait_for_selector("#receipt:visible")
        assert page.inner_text("#ticketCode") == code
        print(code, page.inner_text("#summary"), flush=True)
        own_score = page.inner_text("#summary").split()[0]
        page.goto(url + "?quality=low&order=" + code[1:])
        page.reload()
        page.wait_for_selector("#guide:visible")
        assert page.inner_text("#goalScore") == "上次 " + own_score
        page.evaluate("location.hash = 'pace=222222222222'")
        page.wait_for_function("document.querySelector('#goalScore').textContent === '目標 1200'")
        page.evaluate("location.hash = ''")
        page.wait_for_function(
            "score => document.querySelector('#goalScore').textContent === '上次 ' + score",
            arg=own_score,
        )
        page.click("#exit")
        page.click("#join")
        if page is viewer:
            assert page.evaluate("document.activeElement.id") == "joinTitle"
        recent = page.locator("#recentOrders button")
        assert recent.count() == 1
        for text in [code, "菠菜鮮蝦・月牙", own_score + " 分"]:
            assert text in recent.inner_text()
        if page is viewer:
            recent.tap()
        else:
            recent.focus()
            page.keyboard.press("Enter")
        page.wait_for_selector("#guide:visible")
        assert page.inner_text("#ticketCode") == code
        assert page.inner_text("#goalScore") == "上次 " + own_score
        page.close()


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "games/dumpling/index.html").exists(), "Run npm run build first"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = playwright.chromium.launch(channel="msedge")
            url = f"http://127.0.0.1:{server.server_port}/games/dumpling/"
            check(browser, url)
            check_live_order(browser, url)
            browser.close()
            print("Visibility simulation, WebGL recovery and video fallback passed.")
        finally:
            server.shutdown()
