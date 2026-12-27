"""Run after npm run build:stair-offline. No Vite server or internet required."""
from pathlib import Path
from playwright.sync_api import sync_playwright

FILE = Path(__file__).resolve().parents[1] / "artifacts/stair-loop/Stair-Loop.html"

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 360}, offline=True)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.on("request", lambda req: errors.append(req.url) if req.url.startswith("http") else None)
    page.add_init_script("""
        window.decoded=[];
        const decode=AudioContext.prototype.decodeAudioData;
        AudioContext.prototype.decodeAudioData=async function(data){
          const buffer=await decode.call(this,data);
          decoded.push(buffer.duration);
          return buffer;
        };
        Object.defineProperty(navigator,"clipboard",{value:{writeText:async t=>window.payload=t}});
    """)
    page.goto(FILE.as_uri())
    page.wait_for_selector("body>canvas")
    page.click("#music")
    page.wait_for_function("decoded.length===2")
    for i in range(1,5):
        page.select_option("#song", str(i))
        page.wait_for_function("n=>decoded.length===n", arg=i+2)
    print("Decoded seconds",page.evaluate("decoded"))
    page.keyboard.press("Escape")
    page.click("#route")
    page.click("#start")
    page.wait_for_selector("#copyDuel", timeout=180000)
    page.click("#copyDuel")
    assert page.evaluate("window.payload") == "220 932 351"
    assert not errors, errors
    browser.close()
    print("Offline playback, idle round and numeric sharing passed")
