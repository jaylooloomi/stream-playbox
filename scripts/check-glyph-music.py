"""Run with Playwright against the local game portal URL."""
import sys
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page=browser.new_page(viewport={"width":390,"height":844})
    errors=[]
    page.on("pageerror",lambda e: errors.append(str(e)))
    page.on("console",lambda m: errors.append(m.text) if m.type=="error" else None)
    page.add_init_script("""window.sources=[];
    window.AudioContext=class extends AudioContext {
      constructor(){super();window.ctx=this;window.meter=this.createAnalyser()}
      createBufferSource(){const node=super.createBufferSource();sources.push(node);return node}
      createGain(){const g=super.createGain();const connect=g.connect.bind(g);
        g.connect=n=>{if(n===this.destination)connect(meter);return connect(n)};return g}
    }""")
    # Seed 48 starts in autumn and transitions to snow after the first reset.
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=48&mode=lite"))
    page.set_default_timeout(10000)
    def click(name):
        page.locator("#"+name).click()
    def hear(title):
        page.wait_for_function("s=>document.querySelector('#now').textContent===s",arg=title)
        print(title,flush=True)
    click("auto")
    assert page.evaluate("sources.length") == 0
    click("music")
    hear("港燈慢行")
    page.wait_for_function("""()=>{const a=new Float32Array(meter.fftSize);
      meter.getFloatTimeDomainData(a);return a.some(v=>Math.abs(v)>.003)}""")
    click("quest")
    hear("巷尾的腳印")
    click("studio")
    hear("橋畔茶屋")
    click("done")
    hear("港燈慢行")
    click("mixOpen")
    for i in range(6):
        page.locator("#track").select_option(str(i))
        hear(page.locator("#track option").nth(i+1).inner_text())
    assert page.evaluate("sources.every(n=>n.loop&&n.buffer.duration>45)")
    if "--screenshots" in sys.argv:
        page.screenshot(path="music.jpg")
    page.locator("#track").select_option("auto")
    click("mixClose")
    click("music")
    page.wait_for_function("ctx.state==='suspended'")
    click("music")
    page.wait_for_function("ctx.state==='running'")
    for hidden in [True,False]:
        page.evaluate("""v=>{Object.defineProperty(document,'hidden',{value:v,configurable:true});
           document.dispatchEvent(new Event('visibilitychange'))}""",hidden)
        page.wait_for_function("ctx.state==='suspended'" if hidden else "ctx.state==='running'")
        if hidden:
            paused = page.evaluate("ctx.currentTime")
            page.wait_for_timeout(400)
            assert page.evaluate("ctx.currentTime") == paused
    click("options")
    click("next")
    page.wait_for_function("document.querySelector('#score').innerText.includes('霜雪')")
    hear("初雪停舟")
    click("auto")
    page.wait_for_function("document.querySelector('#now').innerText==='六燈夜祭'",timeout=80000)
    assert not errors,errors
    print("PASS")
    browser.close()
