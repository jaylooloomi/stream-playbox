"""Run with Vite and Python Playwright. Observe live Web Audio gain after crossfades."""
from playwright.sync_api import sync_playwright

PROBE = """
window.voices = [];
const connect = AudioBufferSourceNode.prototype.connect;
AudioBufferSourceNode.prototype.connect = function(gain) {
    voices.push([this,gain]);
    this.addEventListener("ended", () => this.done = true);
    return connect.call(this,gain);
};
window.mix = () => voices.filter(([s,g]) => !s.done && s.loop && g.gain.value > .001)
    .map(([s,g]) => [s.buffer.duration,g.gain.value]);
"""

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 320, "height": 568})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script(PROBE)
    page.goto("http://127.0.0.1:5173/games/stair-loop/?sky=day")
    page.wait_for_selector("body>canvas")
    page.click("#music")

    def check(duration=None, scale=1):
        # Decoding time depends on the machine. Wait for the mix to arrive, then
        # look again a second later so a passing value has to be a settled one.
        page.wait_for_function("voices.length > 0")
        expected = [] if duration is None else sorted([(duration, .38), (34.5, .12)])

        def matches():
            tracks = sorted(page.evaluate("mix()"))
            return tracks, len(tracks) == len(expected) and all(
                abs(seconds - length) < .05 and abs(gain - level * scale) < .005
                for (seconds, gain), (length, level) in zip(tracks, expected)
            )

        for _ in range(80):
            if matches()[1]:
                break
            page.wait_for_timeout(100)
        page.wait_for_timeout(1000)
        tracks, settled = matches()
        assert settled, tracks

    check(39.88)
    for i, duration in enumerate([39.88,31.88,47.88,38.28,29.88]):
        page.select_option("#song", str(i))
        check(duration)
    page.click("#listen")
    check()
    page.click("#listen")
    page.select_option("#song", "-1")
    page.keyboard.press("Escape")
    page.click("#route")
    check(31.88)
    page.click("#start")
    check(29.88, .48)
    page.click("#sound")
    check()
    page.click("#exit")
    check()
    page.keyboard.press("k")
    check(31.88)
    page.click("#music")
    page.select_option("#song","2")
    page.press("#musicLevel","Home")
    page.press("#lakeLevel","End")
    page.click("#listen")
    page.click("#master")
    page.reload()
    page.wait_for_selector("body>canvas")
    page.click("#music")
    assert page.input_value("#song")=="2"
    assert page.input_value("#musicLevel")=="0"
    assert page.input_value("#lakeLevel")=="100"
    assert page.get_attribute("#master","aria-pressed")=="true"
    page.keyboard.press("Escape")
    page.click("#start")
    assert page.evaluate("voices.length")==0
    page.click("#sound")
    assert page.evaluate("voices.length")==0
    page.click("#exit")
    page.click("#music")
    page.click("#listen")
    page.wait_for_function("mix().length===1 && mix()[0][1]>.99")
    page.evaluate("""Object.defineProperty(document,'hidden',{value:true});
        document.dispatchEvent(new Event('visibilitychange'))""")
    check()
    assert not errors, errors
    browser.close()
    print("Five loops, ambient layer, crossfades, challenge and visibility passed")
