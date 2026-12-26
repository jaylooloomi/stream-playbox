"""Exercise actual WebGL context loss with Chromium and the Vite server."""
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:5173/games/stair-loop/"


def interrupt(page):
    page.evaluate("""()=>{
        const gl = document.querySelector("body>canvas").getContext("webgl2");
        window.loss = gl.getExtension("WEBGL_lose_context");
        loss.loseContext();
    }""")
    page.wait_for_selector("#graphics[open]")


def state(page):
    return page.evaluate("""()=>['round','score','combo','feedback','laps','marker']
      .map(id => document.getElementById(id)).map(e=>[e.innerText,e.style.left])""")


with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 390, "height": 844})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.set_default_timeout(15000)
    page.goto(URL)
    page.wait_for_selector("body>canvas")
    page.click("#start")
    page.wait_for_function("parseFloat(document.querySelector('#marker').style.left)>20")
    interrupt(page)
    frozen = state(page)
    page.keyboard.press("Space")
    page.keyboard.press("Escape")
    page.wait_for_timeout(2800)
    assert state(page) == frozen
    page.evaluate("loss.restoreContext()")
    page.wait_for_selector("#resumeGame")
    page.wait_for_timeout(500)
    assert state(page) == frozen
    page.click("#resumeGame")
    page.wait_for_function("v=>document.querySelector('#marker').style.left!==v", arg=frozen[-1][1])
    page.click("#exit")
    page.click("#pause")
    interrupt(page)
    page.wait_for_timeout(400)
    page.evaluate("loss.restoreContext()")
    page.wait_for_selector("#graphics", state="hidden")
    assert "paused" in page.get_attribute("#pause","class")
    page.click("#pause")
    page.wait_for_function("v=>document.querySelector('#laps').innerText!==v",arg=page.inner_text("#laps"))
    assert not errors, errors
    fallback = browser.new_page()
    fallback.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
      HTMLCanvasElement.prototype.getContext = function(type,...args){
        return type==='webgl2' ? null : get.call(this,type,...args);
      }""")
    fallback.goto(URL)
    fallback.wait_for_selector("#graphics[open] #reloadGame",timeout=10000)
    assert "WebGL 2" in fallback.inner_text("#graphicsMessage")
    browser.close()
    print("Challenge freeze, explicit resume, paused sandbox and WebGL fallback passed")
