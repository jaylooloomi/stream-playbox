import base64
import json
import runpy
import sys
from pathlib import Path

from playwright.sync_api import sync_playwright

q = runpy.run_path("scripts/ink-drop-stream.py")
d = Path(sys.argv[1])
d.mkdir(parents=True, exist_ok=True)


def launch(p):
    return p.chromium.launch(
        channel="chrome",
        headless=False,
        args=["--window-size=1320,930", "--disable-backgrounding-occluded-windows"],
    )


def bind(a, seq):
    def route(r):
        name = r.request.url.split("/")[-1]
        if name.startswith("inkDrop-") and name.endswith(".js"):
            src = (q["ROOT"] / "assets" / name).read_text("utf8")
            init = "Math.floor(Math.random()*4294967296)"
            assert src.count(init) == 1
            r.fulfill(
                content_type="application/javascript",
                body=src.replace(init, "window.deck()"),
            )
        else:
            q["local_asset"](r)

    a.context.route("**/*", route)
    a.add_init_script(seq)


def snap(a, v):
    a.screenshot(path=str(d / (v + ".jpg")), quality=81)


if __name__ == "__main__":
    v = "new"
    with sync_playwright() as p:
        b = launch(p)
        a = b.new_page(viewport={"width": 1280, "height": 720})
        bind(
            a,
            "let counter=37;window.deck=()=>counter<=41?counter++:Math.floor(Math.random()*4294967296);",
        )
        a.add_init_script("""let connect=AudioNode.prototype.connect;window.mix=[];
  AudioNode.prototype.connect=function(node,...args){
   if(node===this.context.destination&&!window.rec){
    const tap=this.context.createMediaStreamDestination();
    connect.call(this,tap);window.rec=new MediaRecorder(tap.stream,{mimeType:'audio/webm;codecs=opus'});
    rec.ondataavailable=e=>{if(e.data.size)mix.push(e.data)};rec.start(1000);
    window.t0=performance.now();window.ctx=this.context;
    let prev;window.report=[];window.seen=[];
    function tick(t){
      if(prev)report.push(+(t-prev).toFixed(2));prev=t;
      const round=+document.querySelector('#round').textContent.split(' ').at(-1);
      if(round!==seen.at(-1)?.[0])seen.push([round,Math.round(t-t0)]);
      requestAnimationFrame(tick)
    }
    requestAnimationFrame(tick)
   }
   return connect.call(this,node,...args)
  }""")
        a.goto(q["BASE"] + "games/ink-drop/?clean=1", wait_until="networkidle")
        a.keyboard.press("m")
        a.wait_for_function("!!window.rec")
        gpu = a.evaluate("""()=>{const gl=document.querySelector('#arena canvas').getContext('webgl2');
   return [gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL),innerWidth,innerHeight,ctx.state,document.visibilityState]}""")
        print(gpu, flush=True)
        assert "GT 710" in gpu[0] and gpu[1:] == [1280, 720, "running", "visible"]
        for i in range(5):
            k = v + str(i + 1)
            for t in ["0:46", "0:22", "0:08"]:
                a.wait_for_function(
                    "t=>document.querySelector('#time').textContent===t||document.querySelector('#result').textContent",
                    arg=t,
                    timeout=55000,
                )
                if a.locator("#result").inner_text():
                    break
                snap(a, k + "-" + t[-2:])
            a.wait_for_function(
                "document.querySelector('#result').textContent.length>0", timeout=35000
            )
            snap(a, k + "-end")
            print(
                k,
                a.evaluate("Math.round(performance.now()-t0)"),
                a.locator("#result").inner_text(),
                flush=True,
            )
            a.wait_for_function(
                "document.body.classList.contains('replaying')", timeout=7000
            )
            a.wait_for_function(
                "n=>+document.querySelector('#round').textContent.split(' ').at(-1)===n",
                arg=i + 2,
                timeout=12000,
            )
        a.evaluate("rec.stop()")
        a.wait_for_timeout(500)
        results = []
        for seconds in (360, 600, 900):
            a.wait_for_function(
                "s=>performance.now()-t0>=s*1000",
                arg=seconds,
                polling=300,
                timeout=370000,
            )
            data = a.evaluate("[report,seen,ctx.state,document.visibilityState]")
            f, r, state, vis = data
            assert state == "running" and vis == "visible"
            assert [z[0] for z in r] == list(range(1, len(r) + 1))
            f.sort()
            row = [
                round(sum(f) / 1000, 3),
                len(r),
                len(f),
                round(1000 * len(f) / sum(f), 2),
                round(sum(f) / len(f), 2),
                f[int(0.95 * len(f))],
                round(sum(f[int(0.95 * len(f)) :]) / len(f[int(0.95 * len(f)) :]), 2),
                max(f),
                sum(val > 1000 for val in f),
            ]
            print(row, flush=True)
            results.append(row)
            (d / "run.json").write_text(
                json.dumps({"gpu": gpu, "samples": results, "rounds": r}, indent=1)
            )
            snap(a, "run" + str(seconds))
        data = a.evaluate(
            """()=>new Promise(r=>{const reader=new FileReader();reader.onload=()=>r(reader.result.split(',')[1]);reader.readAsDataURL(new Blob(mix))})"""
        )
        (d / (v + ".webm")).write_bytes(base64.b64decode(data))
        b.close()
