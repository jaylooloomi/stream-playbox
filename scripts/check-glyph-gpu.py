"""Measure a real-time tour with native Chromium GPU acceleration, without modifying the game."""
from argparse import ArgumentParser
from statistics import median
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

parser = ArgumentParser()
parser.add_argument("base")
parser.add_argument("--seconds", type=int, default=30)
parser.add_argument("--width", type=int, default=1920)
parser.add_argument("--height", type=int, default=1080)
parser.add_argument("--modes", nargs="+", default=["auto","lite","full"], choices=["auto","lite","full"])
args = parser.parse_args()
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", args=["--enable-gpu"])
    for mode in args.modes:
        page = browser.new_page(viewport={"width":args.width,"height":args.height})
        errors=[]
        page.on("pageerror",lambda error:errors.append(str(error)))
        page.goto(urljoin(args.base,"games/living-pixels/?seed=16&mode="+mode))
        page.wait_for_function("document.querySelector('#score')?.textContent.includes('/6')")
        renderer=page.evaluate("""()=>{
          const gl=document.querySelector('canvas').getContext('webgl2');
          return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
        }""")
        print(mode,renderer,flush=True)
        assert renderer and not any(name in renderer.lower() for name in
            ["swiftshader","llvmpipe","software","warp","basic render"]), "Software renderer"
        data=page.evaluate("""seconds=>new Promise(resolve=>{
          const canvas=document.querySelector('canvas'), samples=[], sizes=[];
          let start, last;
          function frame(now){
            start??=now;
            const elapsed=now-start;
            const size=canvas.width+'x'+canvas.height;
            if(sizes.at(-1)?.size!==size)sizes.push({size,ms:Math.round(elapsed)});
            if(last!==undefined && last-start>=3000)samples.push(now-last);
            last=now;
            if(elapsed<3000+seconds*1000)requestAnimationFrame(frame);
            else resolve({samples,sizes,score:document.querySelector('#score').textContent});
          }
          requestAnimationFrame(frame);
        })""",args.seconds)
        times=data["samples"]
        assert times and not errors,errors
        print(data["sizes"],data["score"],flush=True)
        print("fps %.1f median %.1f ms p95 %.1f ms worst %.1f ms frames %d" %
              (1000*len(times)/sum(times),median(times),sorted(times)[int(.95*len(times))],max(times),len(times)),flush=True)
        page.close()
    browser.close()
