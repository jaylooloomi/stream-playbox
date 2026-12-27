"""Play a missed chef order and a successful retry on the production build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def play(page, win):
    for i in range(12):
        page.wait_for_selector("#guide:visible")
        if i == 1:
            hint = page.locator("#result")
            assert hint.is_visible()
            assert hint.inner_text().startswith("上一步 · 放餡")
            assert ("晚一點按" if win else "早一點按") in hint.inner_text()
        if win and i == 4:
            assert page.locator("#result").get_attribute("data-miss") is None
        if i == 3:
            assert "70" in page.inner_text("#chefGuide")
        if i == 4 and not win:
            assert "未達標" in page.inner_text("#chef")
        if i == 11 and not win:
            for digits, hint in [
                ("0" * 11 + "1", "70 平・100 勝"),
                ("0" * 11 + "2", "100 分追平"),
                ("2" * 12, "最高 320 分"),
            ]:
                page.evaluate("s => location.hash = 'pace=' + s", digits)
                page.wait_for_function("s => document.querySelector('#gap').textContent === s", arg=hint)
                assert page.inner_text("#nextScore") == ""
            page.evaluate("location.hash = ''")
            page.wait_for_selector("#pace", state="hidden")
        if i == 11 and win:
            assert page.inner_text("#gap") == "任一檔都勝"
        # Drive the real keyboard handler from the same animation frame
        # as the timing read, avoiding transport latency on slower machines.
        feedback = page.wait_for_function("""([success, first, outbound]) => {
          const style = document.querySelector('#guide').style;
          const position = parseFloat(style.getPropertyValue('--position'));
          if (first) {
            const last = window.lastChefPosition;
            window.lastChefPosition = position;
            if (last == null || position < 3 || position > 20 ||
                last === position || (position > last) !== outbound) return false;
          }
          const delta = Math.abs(position - parseFloat(style.getPropertyValue('--target')));
          if (success ? (delta < 7 || delta > 13) : delta < 19) return false;
          window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));
          return document.querySelector('#result').textContent;
        }""", arg=[win and 3 <= i <= 5, i == 0, win])
        if i == 0:
            assert ("晚一點按" if win else "早一點按") in feedback.json_value()
        feedback.dispose()
        page.wait_for_selector("#guide", state="hidden")
    page.wait_for_selector("#grades button:visible")
    assert ("花漾拼盤" in page.inner_text("#dish")) == win
    assert ("晚一點按" if win else "早一點按") in page.inner_text("#advice")
    print("flowers" if win else "plain", page.inner_text("#summary").split()[0], flush=True)


def check_stamp(browser, url):
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.goto(url + "?quality=low")
    page.wait_for_selector("#dish:not(:empty)")
    page.tap("#book")
    page.tap("#stamps button:nth-child(13)")
    for i in range(3):
        page.wait_for_selector("#guide:visible")
        assert page.evaluate("localStorage.getItem('dumpling.stamps.v1')") is None
        page.wait_for_function("""() => {
          const style = document.querySelector('#guide').style;
          if (Math.abs(parseFloat(style.getPropertyValue('--position')) -
                       parseFloat(style.getPropertyValue('--target'))) > 5) return false;
          window.dispatchEvent(new KeyboardEvent('keydown', {code: 'Space'}));
          return true;
        }""")
        page.wait_for_selector("#guide", state="hidden")
    assert page.inner_text("#score").startswith("300 ")
    assert page.evaluate("localStorage.getItem('dumpling.stamps.v1')") == "[12]"
    page.reload()
    page.wait_for_selector("#dish:not(:empty)")
    page.tap("#book")
    assert page.locator('#stamps [data-earned="true"]').count() == 1
    assert page.get_attribute("#stamps button:nth-child(13)", "data-earned") == "true"
    page.close()
    print("First perfect dumpling survives reload before the rest of the plate.")


def check(browser, url):
    context = browser.new_context(viewport={"width":390,"height":844},has_touch=True)
    page = context.new_page()
    page.add_init_script("""{
        const raf = window.requestAnimationFrame.bind(window);
        window.frameCount = 0;
        window.requestAnimationFrame = callback => raf(time => {
            window.frameCount++;
            callback(time);
        });
    }""")
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console", lambda msg: errors.append(msg.text)
            if msg.type == "error" and "Shader Error" in msg.text else None)
    lobby = page.context.new_page()
    lobby.goto(url + "../../")
    badge = lobby.locator('[data-game-id="dumpling"] .card-best')
    badge.wait_for(state="attached")
    assert not badge.is_visible()
    lobby.click('[data-howto="dumpling"]')
    video = lobby.locator(".howto-demo video").element_handle()
    video.evaluate("v => { v.muted = v.loop = true; return v.play() }")
    page.bring_to_front()
    page.goto(url+"?quality=low&order=R123456")
    page.evaluate("""() => {
        Object.defineProperty(navigator, 'clipboard', {
          value: {writeText: async text => { window.copied = text }}
        })
    }""")
    play(page, False)
    badge.wait_for(state="visible")
    assert "240" in badge.inner_text()
    assert video.evaluate("v => v.isConnected && !v.paused")
    assert page.inner_text("#ticketCode") == "#R123456"
    await_label = page.inner_text("#copyLabel")
    page.tap("#copy")
    page.wait_for_function("() => !!window.copied")
    first = page.evaluate("window.copied")
    assert first == url + "?order=R123456#pace=000000000000"
    page.wait_for_function("label => document.querySelector('#copyLabel').textContent === label", arg=await_label)
    assert "240" in await_label
    page.emulate_media(reduced_motion="reduce")
    page.tap("#retry")
    play(page, True)
    # Reduced motion shows a static result immediately. It should cost no
    # more animation callbacks until the player starts another order.
    assert page.evaluate("""async () => {
        const before = window.frameCount;
        await new Promise(resolve => setTimeout(resolve, 500));
        return window.frameCount === before;
    }""")
    assert "390" in badge.inner_text()
    lobby.reload()
    badge.wait_for(state="visible")
    assert "390" in badge.inner_text()
    lobby.close()
    for w,h in [(390,844),(320,568),(844,390),(570,390),(1280,800)]:
        page.set_viewport_size({"width":w,"height":h})
        page.wait_for_timeout(200)
        assert page.evaluate("""() => {
          const labels = [...document.querySelectorAll('#grades button')];
          const controls = [...document.querySelectorAll('#receipt button,header,#sound,#copy')];
          return labels.every(button => {
            const b = button.getBoundingClientRect();
            return b.x >= 0 && b.right <= innerWidth && b.y >= 0 && b.bottom <= innerHeight &&
              controls.every(c => {
                const a = c.getBoundingClientRect();
                return a.left >= b.right || a.right <= b.left || a.top >= b.bottom || a.bottom <= b.top;
              });
          });
        }"""),(w,h)
    page.tap("#grades button:first-child")
    page.tap("#copy")
    page.wait_for_function("old => window.copied !== old", arg=first)
    latest = page.evaluate("window.copied")
    digits = latest.split("#pace=")[1]
    score = sum([20, 70, 100][int(d)] for d in digits)
    assert len(digits) == 12 and score == int(page.inner_text("#summary").split()[0])
    page.evaluate("() => location.hash = 'pace=222222222222'")
    page.wait_for_function("() => document.querySelector('#comparison').textContent.includes('1200')")
    for width in (320, 390, 501, 1280):
        page.set_viewport_size({"width": width, "height": 800})
        comparison = page.inner_text("#comparison")
        assert "落後 810" in comparison and "比上次 +150 分" in comparison, comparison
        assert page.eval_on_selector("#receipt", "el => el.scrollWidth <= el.clientWidth")
    assert "落後 240" in page.inner_text("#steps")
    page.evaluate("() => location.hash = ''")
    page.wait_for_function("() => document.querySelector('#comparison').textContent === '比上次 +150 分'")
    assert "平手" in page.inner_text("#steps")
    page.tap("#practice")
    page.wait_for_selector("#guide:visible")
    assert "韭菜鮮肉・手搓圓餃" in page.inner_text("#dish")
    assert not errors,errors
    context.close()
    print("Chef miss, retry, reward, labels and practice passed.")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = playwright.chromium.launch(channel="msedge")
            url = f"http://127.0.0.1:{server.server_port}/games/dumpling/"
            check_stamp(browser, url)
            check(browser, url)
            browser.close()
        finally:
            server.shutdown()
