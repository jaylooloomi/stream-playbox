"""Exercise automatic resolution with real frame times and brief main-thread load."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", args=["--enable-gpu"])
    height = int(sys.argv[2]) if len(sys.argv)>2 else 720
    page = browser.new_page(viewport={"width":1280,"height":height})
    errors=[]
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=auto&clean=1"))
    page.wait_for_function("document.querySelector('#score')?.textContent.includes('/6')")
    renderer=page.evaluate("""()=>{
        const gl=document.querySelector('canvas').getContext('webgl2');
        return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL);
    }""")
    print(renderer, flush=True)
    assert not any(x in renderer.lower() for x in ["swiftshader","llvmpipe","software","warp","basic render"])
    page.evaluate("""()=>{
        const canvas=document.querySelector('canvas'), score=document.querySelector('#score');
        let start, last, frames=0, previousWidth, night;
        window.events=[];
        function frame(now){
            start??=now;
            last??=now;
            const elapsed=now-start, current=score.textContent.split('・')[0].trim();
            if(previousWidth!==canvas.width || current!==night || now-last>=10000){
                events.push({ms:Math.round(elapsed),width:canvas.width,night:current,
                    fps:frames ? Math.round(10000*frames/(now-last))/10 : null});
                previousWidth=canvas.width;
                night=current;
                frames=0;
                last=now;
            }
            frames++;
            if(elapsed<6000){
                const end=performance.now()+36;
                while(performance.now()<end){}
            }
            requestAnimationFrame(frame);
        }
        requestAnimationFrame(frame);
    }""")
    count=0
    low=None
    for _ in range(60):
        page.wait_for_timeout(5000)
        events=page.evaluate("window.events")
        for i in range(count,len(events)):
            event=events[i]
            print(event,flush=True)
            if event['width']==1100 and low is None: low=event
            if low and event['width']>1100:
                assert event['night']!=events[i-1]['night'] and event['ms']-low['ms']>=29900
                assert not errors,errors
                print('PASS: restored on a new night')
                browser.close()
                sys.exit(0)
        count=len(events)
    assert low is not None and not errors,errors
    print("INCONCLUSIVE: no recovery in five minutes. Check sustained frame rate.")
    sys.exit(2)
