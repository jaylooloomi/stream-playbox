from playwright.sync_api import sync_playwright
import runpy
from pathlib import Path

qa = runpy.run_path(str(Path(__file__).with_name("ink-drop-stream.py")))
with sync_playwright() as p:
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
    a = b.new_page(viewport={"width": 390, "height": 844})
    a.set_default_timeout(7000)
    errors = []
    requests = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.on("request", lambda req: requests.append(req.url) if ".mp3" in req.url else None)
    a.add_init_script("""const connect=AudioNode.prototype.connect, start=AudioBufferSourceNode.prototype.start;
 window.durations=[];
 AudioBufferSourceNode.prototype.start=function(...args){durations.push([this.buffer.duration,this.loop]);return start.apply(this,args)};
 AudioNode.prototype.connect=function(dest,...args){if(dest instanceof AudioDestinationNode){window.ctx=this.context;window.meter=ctx.createAnalyser();connect.call(this,meter)}return connect.call(this,dest,...args)};
 window.level=()=>{const d=new Float32Array(meter.fftSize);meter.getFloatTimeDomainData(d);return Math.max(...d.map(Math.abs))}""")
    a.route("**/*", qa["local_asset"])
    a.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
    assert not requests
    a.locator("#sound").click()

    def hear(title):
        a.wait_for_function(
            't=>document.querySelector("#now-playing").textContent===t', arg=title
        )
        a.wait_for_function("level()>.002")
        print(title, a.evaluate("level()"), flush=True)

    hear("軌道交鋒")
    # The countdown and replay must already be warming during the first match.
    a.wait_for_function("""() => ['orbit','sprint','brush','cabin'].every(name =>
        performance.getEntriesByType('resource').some(entry =>
            entry.name.endsWith('/audio/' + name + '.mp3')))""")
    assert len(requests) == 4
    assert a.evaluate(
        "document.querySelector('#mixer').scrollWidth<=document.querySelector('#mixer').clientWidth"
    )
    for slider in ["music", "room", "fx"]:
        a.locator("#" + slider + "-level").fill("0")
    a.wait_for_function("level()<.00001")
    a.locator("#room-level").fill("52")
    a.wait_for_function("level()>.0002")
    a.locator("#music-level").fill("42")
    a.locator("#fx-level").fill("90")
    for key, title in [
        ("ignition", "霓虹起跑"),
        ("lounge", "星港漫步"),
        ("brush", "筆墨飛舞"),
        ("sprint", "最後衝刺"),
        ("auto", "軌道交鋒"),
    ]:
        a.locator("#mixer select").select_option(key)
        hear(title)
    a.locator("#mute").click()
    a.wait_for_function("ctx.state==='suspended'")
    a.locator("#mute").click()
    hear("軌道交鋒")
    a.locator("#mix-close").click()
    a.locator("footer button").nth(1).click()
    hear("霓虹起跑")
    a.keyboard.press("ArrowLeft")
    hear("軌道交鋒")
    a.keyboard.press("p")
    a.wait_for_function("level()<.00001")
    a.keyboard.press("p")
    a.wait_for_function("document.body.classList.contains('busy')")
    a.keyboard.press("p")
    a.locator("#try").click()
    hear("星港漫步")
    a.locator("#puzzle-sound").click()
    a.wait_for_function("ctx.state==='suspended'")
    a.locator("#back").click()
    a.keyboard.press("p")
    a.keyboard.press("m")
    hear("軌道交鋒")
    assert a.evaluate("durations.every(([d,loop])=>loop&&d>=15&&d<=22.01)")
    print(
        "All five tracks and the isolated ambience played from the local Pages build."
    )
    assert len(requests) == 6 and not errors
