"""Run against the Vite server with Python Playwright and its Chromium browser."""

import argparse
from urllib.parse import urljoin

from playwright.sync_api import sync_playwright


def verify(origin):
    base = urljoin(origin.rstrip("/") + "/", "games/bead-pen/")
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(
            executable_path=playwright.chromium.executable_path,
            args=["--enable-unsafe-swiftshader"],
        )
        context = browser.new_context(
            viewport={"width": 375, "height": 680}, has_touch=True
        )
        # Capture share actions without replacing the tester's clipboard.
        context.add_init_script("""
          Object.defineProperty(navigator, 'clipboard', {
            value: { writeText: async text => { window.lastShare = text } }
          })
        """)
        page = context.new_page()
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(20000)
        # Correct answer is first for all five questions in this fixture.
        link = base + "#quiz=06n0dr0kv0rz0z3"
        page.goto(link)
        page.click("#start")
        page.click("#sound")
        assert page.locator("#sound.active").count() == 1
        frozen_quiz = page.locator("progress").evaluate("p => p.value")
        page.wait_for_timeout(500)
        assert page.locator("progress").evaluate("p => p.value") == frozen_quiz
        page.click("#mixDone")
        for i in range(5):
            page.wait_for_selector("#answers button:enabled")
            if i < 4:
                page.keyboard.press("2" if i == 2 else "1")
            page.wait_for_selector("#answers button:first-child.right")
        page.wait_for_selector("#invite")
        assert page.locator("#recap .hit").count() == 3
        recap = page.locator("#recap button")
        total = page.locator("#summary").inner_text()
        for index in [2, 4, 0]:
            recap.nth(index).click()
            assert recap.nth(index).get_attribute("title") in page.locator("#message").inner_text()
            assert page.locator("#summary").inner_text() == total
        assert page.locator("#recap button[aria-pressed=true]").count() == 1
        page.click("#invite")
        assert page.evaluate("window.lastShare") == link
        points = page.evaluate("localStorage.getItem('bead-pen:best')")
        assert 300 <= int(points) <= 600

        page.click("#again")
        with page.expect_popup() as solo_popup:
            page.click("#project")
        frozen = page.evaluate("""() => {
          Object.defineProperty(document, 'hidden', {configurable:true, value:true})
          document.dispatchEvent(new Event('visibilitychange'))
          return document.querySelector('progress').value
        }""")
        page.wait_for_timeout(800)
        assert page.locator("progress").evaluate("p => p.value") == frozen
        page.evaluate("""() => {
          delete document.hidden
          document.dispatchEvent(new Event('visibilitychange'))
        }""")
        page.wait_for_function("v => document.querySelector('progress').value > v", arg=frozen)
        solo_popup.value.close()
        page.wait_for_selector("#project:not(.active)")
        page.click("#exit")
        page.evaluate("""() => {
          window.tracks = []
          const start = AudioBufferSourceNode.prototype.start
          AudioBufferSourceNode.prototype.start = function(...args) {
            if (this.loop) window.tracks.push(this)
            return start.apply(this, args)
          }
        }""")
        # Sound was enabled by the first press during the quiz. Restart the
        # loop so this hook can observe it.
        page.click("#sound")
        page.click("#power")
        page.click("#power")
        page.wait_for_function("tracks.length === 1")
        for i in range(1, 5):
            page.locator("#mixer section button").nth(i).click()
            page.wait_for_function("n => tracks.length === n", arg=i+1)
        assert page.evaluate("tracks.every(s => Math.abs(s.buffer.duration - 39) < .1)")
        page.locator("#beadLevel").press("Home")
        page.click("#mixDone")
        # Headless tabs stay foregrounded. Simulate visibility notifications
        # while checking the real Web Audio clock and popup lifecycle.
        with page.expect_popup() as audio_popup:
            page.click("#project")
        page.evaluate("""() => {
          Object.defineProperty(document, 'hidden', {configurable:true, value:true})
          document.dispatchEvent(new Event('visibilitychange'))
        }""")
        page.wait_for_timeout(250)
        assert page.evaluate("tracks.at(-1).context.state") == "running"
        audio_popup.value.close()
        page.wait_for_function("tracks.at(-1).context.state === 'suspended'", polling=100)
        page.evaluate("""() => {
          delete document.hidden
          document.dispatchEvent(new Event('visibilitychange'))
        }""")
        page.wait_for_function("tracks.at(-1).context.state === 'running'")
        page.click("#sound")
        page.evaluate("tracks.at(-1).onended = () => window.muted = true")
        page.click("#power")
        page.wait_for_function("window.muted")
        page.click("#mixDone")
        page.click("#clear")
        page.keyboard.press("ArrowRight")
        page.keyboard.press("Space")
        page.keyboard.press("Shift+ArrowDown")
        page.keyboard.press("Shift+ArrowLeft")
        draft = "sessionStorage.getItem('bead-pen:draft')"
        three = page.evaluate(draft)
        assert len(three) == 6
        page.keyboard.press("Control+z")
        assert len(page.evaluate(draft)) == 4
        page.keyboard.press("Control+Shift+z")
        assert page.evaluate(draft) == three
        page.click("#clear")
        for i in range(5):
            page.touchscreen.tap(146 + i * 10, 310)
        page.click("#play")
        page.click("#draw")
        page.click("#share")
        drawing = page.evaluate("window.lastShare")
        assert len(drawing.split("#art=")[1]) == 10
        page.goto(base + "?reload")
        page.wait_for_selector("#mixer section button", state="attached")
        assert page.locator("#beadLevel").input_value() == "0"
        assert page.locator("#mixer section button").last.get_attribute("aria-pressed") == "true"
        assert not page.locator("#sound.active").count()
        page.click("#draw")
        page.click("#share")
        assert page.evaluate("window.lastShare") == drawing

        page.click("#play")
        with page.expect_popup() as opened:
            page.click("#project")
        screen = opened.value
        screen.on("pageerror", lambda error: errors.append(str(error)))
        screen.set_viewport_size({"width": 840, "height": 472})
        page.touchscreen.tap(187, 320)
        page.wait_for_selector("#quickMenu[open]")
        assert not screen.locator("#quickMenu").count()
        page.click("#quickMenu [data-action=write]")
        assert page.locator("#lettering input").evaluate("e => document.activeElement === e")
        page.keyboard.press("Tab")
        page.keyboard.press("?")
        page.click("#quickMenu [data-action=back]")
        screen.wait_for_function("""() => {
          const c = document.querySelector('canvas')
          return c.width > 375 && Math.abs(c.width - c.clientWidth) <= 1
        }""")
        page.click("#schedule")
        page.fill("#entries", "73,2027")
        assert "73,2027" not in screen.content()
        assert not screen.locator("button, input, textarea").count()
        snapshot = screen.screenshot()
        page.wait_for_timeout(700)
        assert screen.screenshot() != snapshot
        page.click("#add")
        page.locator("#motifs button").first.click()
        page.click("#playNow")
        assert "1/3" in page.locator("#schedule").inner_text()
        page.click("#next")
        assert "2/3" in page.locator("#schedule").inner_text()
        page.click("#schedule")
        page.fill("#entries", "HI")
        page.click("#playLater")
        page.click("#next")
        assert "3/4" in page.locator("#schedule").inner_text()
        screen.close()
        page.wait_for_function("document.querySelector('canvas').width === 375")
        page.reload()
        page.wait_for_selector("#schedule.active")
        assert "3/4" in page.locator("#schedule").inner_text()
        page.click("#next")
        assert "4/4" in page.locator("#schedule").inner_text()
        page.click("#schedule")
        page.click("#stopList")
        assert not page.locator("#schedule.active").count()
        assert page.evaluate("sessionStorage.getItem('bead-pen:playlist')") is None
        with page.expect_popup() as reopened:
            page.click("#project")
        screen = reopened.value
        screen.on("pageerror", lambda error: errors.append(str(error)))

        page.click("#live")
        assert page.input_value("#chatWait") == "10"
        assert not screen.locator("#chatWait").count()
        screen.wait_for_selector("#options span")
        assert screen.locator("#options span").all_text_contents() == page.locator("#answers button").all_text_contents()
        # The pen stops early. Single beads then surface while chat answers,
        # without revealing the answer or completing the picture.
        page.wait_for_function("document.querySelector('progress')?.value >= .319")
        page.wait_for_function("document.querySelector('progress').value > .5")
        page.wait_for_function("document.querySelector('progress').value >= .57")
        page.wait_for_timeout(2500)
        assert page.locator("progress").evaluate("p => p.value") < .65
        assert not page.locator(".right").count()
        page.click("#autoHost")
        screen.wait_for_function("document.querySelector('#prompt').textContent.includes('秒揭曉')")
        page.select_option("#chatWait", "30")
        screen.wait_for_function("document.querySelector('#prompt').textContent.includes('30 秒揭曉')")
        page.select_option("#chatWait", "5")
        screen.wait_for_function("document.querySelector('#prompt').textContent.includes('5 秒揭曉')")
        page.click("#autoHost")
        screen.wait_for_function("!document.querySelector('#prompt').textContent.includes('秒揭曉')")
        page.keyboard.press("Space")
        page.wait_for_selector(".right")
        screen.wait_for_selector(".correct")
        assert screen.locator(".correct").inner_text() == page.locator(".right").inner_text()
        page.click("#autoHost")
        screen.wait_for_function("document.querySelector('#prompt').textContent.includes('第 2 題')")
        screen.wait_for_function("document.querySelector('#prompt').textContent.includes('秒揭曉')")
        screen.wait_for_selector(".correct")
        assert "秒換題" in screen.locator("#prompt").inner_text()
        page.click("#autoHost")
        screen.close()
        page.wait_for_selector("#project:not(.active)")
        page.click("#host")
        assert page.locator("progress").evaluate("p => p.value") < .2
        # Lose the GPU context in the middle of a live question. A stalled
        # renderer must not consume any more of the players' answering time.
        page.evaluate("""() => {
          const gl = document.querySelector('canvas').getContext('webgl2')
          window.loss = gl.getExtension('WEBGL_lose_context')
          loss.loseContext()
        }""")
        page.wait_for_selector("#recovery[open]")
        progress = page.locator("progress")
        frozen = progress.evaluate("p => p.value")
        page.set_viewport_size({"width": 740, "height": 390})
        page.wait_for_timeout(600)
        assert progress.evaluate("p => p.value") == frozen
        page.evaluate("loss.restoreContext()")
        page.wait_for_selector("#recovery", state="hidden")
        page.wait_for_function("v => document.querySelector('progress').value > v", arg=frozen)
        # Fragment-only navigation does not reload the game. Exercise history
        # and verify the drawing itself, not just the address bar.
        page.goto(base + "#art=010203")
        page.wait_for_selector("#draw:visible")
        page.evaluate("window.sameGame = true")
        page.goto(link)
        page.wait_for_selector("#start:visible")
        page.go_back()
        page.click("#draw")
        page.click("#share")
        page.wait_for_function("window.lastShare?.endsWith('#art=010203')")
        page.go_forward()
        page.wait_for_selector("#start:visible")
        assert page.evaluate("window.sameGame")
        assert page.evaluate(draft) == "010203"
        page.goto(base + "#art=0405")
        page.click("#draw")
        page.click("#share")
        page.wait_for_function("window.lastShare?.endsWith('#art=0405')")
        page.goto(base + "#art=bad")
        assert page.locator("#replay").is_visible()
        page.goto(origin)
        best = page.locator('[data-game-id="bead-pen"] .card-best').first
        assert points in best.text_content()
        # On systems without WebGL2 the user should have an actionable retry.
        page.add_init_script("""
          const original = HTMLCanvasElement.prototype.getContext
          HTMLCanvasElement.prototype.getContext = function(type, ...args) {
            return type === 'webgl2' ? null : original.call(this, type, ...args)
          }
        """)
        page.goto(base)
        page.wait_for_selector("#recovery[open] #retry")
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("origin", help="Local Vite root, including any base path")
    verify(parser.parse_args().origin)
    print("Bead Pen browser checks passed")
