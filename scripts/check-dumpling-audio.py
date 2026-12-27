"""Run after npm run build with Python Playwright and Edge."""
import argparse
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def check(page, url):
    errors, loads = [], []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda r: loads.append(r.url) if ".mp3" in r.url else None)
    page.add_init_script("""window.loops=[];
      const start=AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start=function(...args){
        if(this.loop)loops.push(this);
        return start.apply(this,args)
      }""")
    page.goto(url)
    page.wait_for_selector("#dish:not(:empty)")
    assert not loads
    page.click("#sound")
    page.wait_for_function("loops.length===2")
    assert page.input_value("#track") == "lantern"
    assert page.evaluate("loops.every(n=>n.context.state==='running' && n.buffer.duration>32)")
    page.click("#mute")
    page.wait_for_function("loops[0].context.state==='suspended'")
    for _ in range(14):
        page.click("#skip")
    assert page.input_value("#track") == "moon"
    assert len(loads) == 2 and page.evaluate("loops.length===2")
    page.click("#mute")
    page.wait_for_function("loops.length===3")
    assert len(loads) == 3 and "moon-" in loads[-1]
    assert not page.inner_text("#audioNote")
    for i, name in enumerate(["rain", "moon", "tea", "market", "lantern"], 4):
        page.select_option("#track", name)
        page.wait_for_function("n=>loops.length===n", arg=i)
        assert not page.inner_text("#audioNote")
    assert len(loads) == 6
    assert page.evaluate("""loops.every(node => {
        const buffer = node.buffer;
        const start = Math.round(node.loopStart * buffer.sampleRate);
        if (start !== Math.round(0.032 * buffer.sampleRate)) return false;
        for (let c = 0; c < buffer.numberOfChannels; c++) {
            const pcm = buffer.getChannelData(c);
            if (Math.abs(pcm[pcm.length - 1] - pcm[start - 1]) > 1e-7) return false;
        }
        return true;
    })""")
    page.click("#mute")
    page.wait_for_function("loops[0].context.state==='suspended'")
    # Returning to the current song while muted must preserve its position.
    page.select_option("#track", "market")
    page.select_option("#track", "lantern")
    page.click("#mute")
    page.wait_for_function("loops[0].context.state==='running'")
    page.wait_for_function("!document.querySelector('#audioNote').textContent")
    assert page.evaluate("loops.length===8")
    page.locator("#ambience").press("Home")
    page.select_option("#track", "tea")
    page.wait_for_function("loops.length===9")
    page.keyboard.press("Escape")
    page.wait_for_selector("#mixer",state="hidden")
    page.reload()
    page.wait_for_selector("#dish:not(:empty)")
    assert len(loads) == 6
    page.click("#sound")
    page.wait_for_function("loops.length===2")
    assert page.input_value("#ambience") == "0"
    assert page.input_value("#track") == "tea"
    assert not errors, errors
    print("Mixer, six lazy assets, loop sources, mute and settings passed.",flush=True)


def check_grades(browser, url):
    page = browser.new_page(viewport={"width":390,"height":844})
    page.add_init_script("""{
        window.hits = [];
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
            if (!this.loop && this.buffer.duration < 0.15) {
                const hit = {buffer: this.buffer, time: args[0]};
                hits.push(hit);
                const stop = this.stop.bind(this);
                this.stop = (...params) => {
                    hit.cancelled = this.context.currentTime;
                    return stop(...params);
                };
            }
            return start.apply(this, args);
        };
    }""")
    page.goto(url + "?quality=low&order=R100761")
    page.wait_for_selector("#guide:visible")
    page.click("#sound")
    page.wait_for_selector('#sound[data-on="true"]', state="attached")
    page.keyboard.press("Escape")
    assert page.evaluate("hits.length") == 0
    for grade, count in [(20, 1), (70, 2), (100, 4), (100, 4)]:
        page.wait_for_selector("#guide:visible")
        if count == 4 and page.evaluate("hits.length") == 4:
            page.click("#sound")
            page.locator("#effects").press("Home")
            page.keyboard.press("Escape")
        page.wait_for_function("""grade => {
            const style = document.querySelector('#guide').style;
            const delta = Math.abs(parseFloat(style.getPropertyValue('--position')) -
                                   parseFloat(style.getPropertyValue('--target')));
            if (grade === 100 ? delta > 5 : grade === 70 ? delta < 7 || delta > 13 : delta < 16)
                return false;
            window.dispatchEvent(new KeyboardEvent('keydown',{code:'Space'}));
            if (grade === 100 && hits.length === 4 && hits[3].cancelled === undefined) {
                Object.defineProperty(document, 'hidden', {value:true, configurable:true});
                document.dispatchEvent(new Event('visibilitychange'));
            }
            return true;
        }""", arg=grade)
        assert page.evaluate("hits.length") == count
        if page.evaluate("document.hidden"):
            assert page.evaluate("hits.slice(-2).every(hit => hit.cancelled < hit.time)")
            page.evaluate("""() => {
                delete document.hidden;
                document.dispatchEvent(new Event('visibilitychange'));
            }""")
        page.wait_for_selector("#guide", state="hidden")
    assert page.evaluate("""hits[0].buffer !== hits[1].buffer &&
        hits[1].buffer === hits[2].buffer && hits[2].buffer === hits[3].buffer &&
        Math.abs(hits[3].time - hits[2].time - 0.1) < 0.01""")
    page.close()
    print("Three score cues, buffer reuse and effects mute passed.", flush=True)


def check_rotation(page):
    """Run one full rotation on the actual AudioContext clock."""
    page.select_option("#repeat", "all")
    page.keyboard.press("Escape")
    for count, name in enumerate(["moon", "lantern", "rain", "market", "tea"], 3):
        page.wait_for_function("n=>loops.length===n", arg=count, timeout=50000)
        assert page.input_value("#track") == name
        print(name, page.evaluate("loops[0].context.currentTime"), flush=True)
    page.click("#sound")
    page.select_option("#repeat", "one")
    page.click("#skip")
    page.wait_for_function("loops.length===8")
    assert page.input_value("#track") == "moon"
    page.keyboard.press("Escape")
    page.wait_for_timeout(35200)
    assert page.evaluate("loops.length===8")
    print("Full rotation and return to single-track mode passed.")


def check_recovery(page):
    # Use a fresh document to remove the previous in-memory decoded tracks.
    page.evaluate("""localStorage.setItem("dumpling.mix.v1", JSON.stringify({track:"tea",repeat:"one"}))""")
    page.route("**/moon-*.mp3", lambda route: route.abort())
    page.reload()
    page.wait_for_selector("#dish:not(:empty)")
    page.click("#sound")
    page.wait_for_function("loops.length===2")
    page.select_option("#repeat", "all")
    page.select_option("#track", "moon")
    page.wait_for_selector("#audioNote:not(:empty)")
    page.click("#mute")
    page.wait_for_function("loops[0].context.state==='suspended'")
    page.wait_for_timeout(5200)
    assert page.input_value("#track") == "moon"
    page.click("#mute")
    page.wait_for_function("loops.length===3", timeout=12000)
    assert page.input_value("#track") == "lantern"
    assert not page.inner_text("#audioNote")
    page.evaluate("""() => {
        Object.defineProperty(document,'hidden',{value:true,configurable:true});
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function("loops[0].context.state==='suspended'")
    page.evaluate("""() => {
        delete document.hidden;
        document.dispatchEvent(new Event('visibilitychange'));
    }""")
    page.wait_for_function("loops[0].context.state==='running'")
    assert page.evaluate("loops.length===3")
    page.reload()
    page.wait_for_selector("#dish:not(:empty)")
    page.click("#sound")
    page.wait_for_function("loops.length===2")
    assert page.input_value("#repeat") == "all"
    print("Missing audio recovery, muted wait, visibility and saved mode passed.")


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--rotation", action="store_true")
    options = parser.parse_args()
    dist = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as playwright:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser=playwright.chromium.launch(channel="msedge")
            check_grades(browser, f"http://127.0.0.1:{server.server_port}/games/dumpling/")
            page=browser.new_page(viewport={"width":390,"height":844},has_touch=True)
            check(page,f"http://127.0.0.1:{server.server_port}/games/dumpling/")
            page.keyboard.press("Escape")
            page.wait_for_function("loops[0].context.currentTime>37",timeout=60000)
            assert page.evaluate("loops.every(n=>n.loop && n.context.state==='running')")
            print("Playback crossed both loop boundaries.")
            if options.rotation:
                page.click("#sound")
                check_rotation(page)
            check_recovery(page)
            browser.close()
        finally:
            server.shutdown()
