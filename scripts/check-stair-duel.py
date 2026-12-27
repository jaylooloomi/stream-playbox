"""Deterministic browser playthrough. Start Vite, then run with Python Playwright."""
import argparse

from playwright.sync_api import sync_playwright


# Substitute only the Vite development response. Keep the real input handlers,
# timing, scoring, camera and pose updates. Draw the sampled frames with WebGL.
def instrument(route):
    response = route.fetch()
    source = response.text()
    loop = "renderer.setAnimationLoop(() => {"
    draw = "renderer.render(scene, camera);"
    # The context restoration handler also draws. Only instrument the frame loop.
    prefix, marker, body = source.partition(loop)
    assert marker and loop not in body and body.count(draw) == 1, "Check Vite instrumentation"
    source = prefix + """window.frame = (() => {
        window.game = challenge;
        window.cheers = cheerStars;""" + body.replace(draw, "if(window.paint) " + draw)
    route.fulfill(response=response, body=source)


def open_game(browser, url, errors, denied=False):
    page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    page.set_default_timeout(10000)
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.route("**/src/stair-loop/main.ts*", instrument)
    clipboard = "undefined" if denied else "{writeText: async text => window.copied=text}"
    page.add_init_script("""
        window.ms = 0;
        performance.now = () => window.ms;
        Object.defineProperty(navigator, 'clipboard', {value: %s});
        localStorage.setItem('stair-loop.mix.v1','{"muted":true}');
    """ % clipboard)
    page.goto(url)
    page.wait_for_function("!!window.frame")
    page.evaluate("window.paint=true; frame()")
    return page


def play(page, offsets, expected):
    events = []
    for turn, offset in enumerate(offsets, 1):
        page.evaluate("""target => {
            window.paint = false;
            frame();
            for(let i=0; i<250 && game.distance>target; i++){
                window.ms += 10;
                frame();
            }
        }""", offset)
        if turn % 2:
            page.keyboard.press("Space")
        else:
            page.tap("#strike")
        state = page.evaluate("""() => {
            for(let i=0; i<4; i++){
                window.ms += 90;
                window.paint = i===3;
                frame();
            }
            return [game.attempts, cheers.visible, game.score];
        }""")
        assert state[0] == turn, state
        assert not page.is_visible("#handoff"), "Strike opened the handoff dialog"
        if state[1]:
            events.append(turn)
    # The panel waits for the last bell to finish ringing.
    assert not page.is_visible("#ticketResult")
    page.evaluate("for(let i=0;i<5;i++){window.ms+=90;frame()}")
    # Successful opening hits also celebrate before the first combo.
    opening = [1, 2] if expected else []
    assert events == opening + expected, events
    assert page.is_visible("#ticketResult")
    print("Cheer rounds", events, "score", state[2])
    return state[2]


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", default="http://127.0.0.1:5173")
    url = parser.parse_args().base.rstrip("/") + "/games/stair-loop/"
    errors = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        host = open_game(browser, url + "?track=spiral", errors)
        host.tap("#start")
        assert play(host, [.28] * 10, [3, 6, 10]) == 950
        host.tap("#copyDuel")
        code = host.evaluate("window.copied")
        assert code == "172 559 411", code
        host.close()

        guest = open_game(browser, url, errors, denied=True)
        guest.tap("#join")
        guest.fill("#ticket", "9")
        guest.tap("#acceptCode")
        assert guest.inner_text("#ticketError")
        guest.fill("#ticket", code)
        guest.tap("#acceptCode")
        assert "950" in guest.inner_text("#targetScore")
        guest.tap("#playSecond")
        assert play(guest, [.05] * 10, [3, 6, 10]) == 1450
        guest.tap("#copyDuel")
        assert guest.input_value("#manualLink") == "160 466 176"
        assert guest.locator("#history span").count() == 20
        guest.tap("#again")
        assert "950" in guest.inner_text("#duel")
        # One early miss breaks the combo. The next six hits earn a new wave.
        assert play(guest, [.05] * 3 + [.65] + [.05] * 6, [3, 7, 10]) == 1080
        guest.tap("#exit")
        guest.evaluate("frame()")
        assert not guest.evaluate("cheers.visible")
        guest.emulate_media(reduced_motion="reduce")
        guest.tap("#start")
        assert not guest.is_visible("#duel")
        assert play(guest, [.05] * 10, []) == 1450
        guest.tap("#pass")
        assert guest.is_visible("#handoff")
        guest.tap("#playSecond")
        assert guest.is_visible("#strike")
        assert "1450" in guest.inner_text("#duel")
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    main()
