"""Real-time native GPU endurance run. Keep each measurement window bounded."""
import sys
from statistics import median
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

minutes = int(sys.argv[2]) if len(sys.argv)>2 else 60
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium",args=["--enable-gpu"])
    page = browser.new_page(viewport={"width":1920,"height":1080})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=auto&clean=1"))
    page.wait_for_function("document.querySelector('#score')?.textContent.includes('/6')")
    renderer=page.evaluate("""()=>{
        const gl=document.querySelector('canvas').getContext('webgl2');
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    }""")
    print(renderer,flush=True)
    assert not any(x in renderer.lower() for x in ["swiftshader","llvmpipe","software","warp","basic render"])
    session=page.context.new_cdp_session(page)
    total=elapsed=0
    previous=None
    for minute in range(1,minutes+1):
        data=page.evaluate("""()=>new Promise(resolve=>{
            const canvas=document.querySelector('canvas'), times=[];
            let start,last;
            function frame(now){
                start??=now;
                if(last!==undefined) times.push(now-last);
                last=now;
                if(now-start<60000)requestAnimationFrame(frame);
                else resolve({times,width:canvas.width,score:document.querySelector('#score').textContent});
            }
            requestAnimationFrame(frame);
        })""")
        times=data["times"]
        total+=len(times)
        elapsed+=sum(times)
        heap=session.send("Runtime.getHeapUsage")["usedSize"]/1048576
        nodes=page.evaluate("document.getElementsByTagName('*').length")
        print("%02d %dpx %.1ffps median %.1f p95 %.1f worst %.1fms heap %.1fMiB nodes %d %s" %
              (minute,data["width"],1000*len(times)/sum(times),median(times),
               sorted(times)[int(.95*len(times))],max(times),heap,nodes,data["score"]),flush=True)
        assert not errors,errors
        assert data["score"]!=previous,"Tour stalled for a minute"
        previous=data["score"]
    print("Overall %.2f fps, %d frames in %.1fs"%(1000*total/elapsed,total,elapsed/1000))
    browser.close()
