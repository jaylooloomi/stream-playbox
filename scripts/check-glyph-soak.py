"""Instrument the Vite dev module only in a disposable Playwright browser.

Advance the real walk loop in small steps, drawing a frame at each checkpoint.
This is an accelerated regression, not a replacement for wall-clock profiling.
"""
import sys
from statistics import median
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    b=pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page=b.new_page(viewport={"width":480,"height":320})
    errors=[]
    page.on("pageerror",lambda e:errors.append(str(e)))
    page.on("console",lambda m:errors.append(m.text) if m.type=="error" else None)
    def instrument(route):
        response=route.fetch()
        source=response.text().replace("\r","")
        token="  const steps = Math.max(1, Math.ceil(dt / 0.06));"
        assert token in source
        source=source.replace(token, """  if(window.measure){
          window.frameTimes.push(ms-window.lastFrame);
          window.lastFrame=ms;
          const startNight=night, startClock=clock;
          const oldSeed=seed;
          const before=lights.map(l=>l.on);
          let lit=lights.filter(l=>l.on).length;
          while(night===startNight && lit===lights.filter(l=>l.on).length){
            const delta=[1/30,1/60,.05][night%3];
            clock+=delta;
            walk(delta);
            if(clock-startClock>35)throw Error('Stall '+night+' '+pos.x+' '+pos.z);
          }
          if(night===startNight){
            window.sequence.push(lights.findIndex((l,i)=>l.on&&!before[i]));
          }
          if(night!==startNight){
            if(lit!==6)throw Error('Reset before finale');
            const history = [...document.querySelectorAll('#recentNights a')];
            if(history.length!==Math.min(5,startNight) ||
              history.some((a,i)=>new URL(a.href).searchParams.get('seed') !==
                String(i ? window.measure.at(-i).seed : oldSeed)))
              throw Error('Stale replay link at night '+startNight);
            window.measure.push({night,clock,seed:oldSeed,ending,route:window.sequence.splice(0).join(','),
              ...r.info.memory,programs:r.info.programs.length});
          }
        }
        const steps = window.measure ? 0 : Math.max(1, Math.ceil(dt / 0.06));""")
        route.fulfill(response=response,body=source)
    page.route("**/games/living-pixels/main.js*",instrument)
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?mode=lite&seed=16"))
    page.wait_for_function("document.querySelector('#score').innerText.includes('/6')")
    session=page.context.new_cdp_session(page)
    page.evaluate("window.sequence=[];window.frameTimes=[];window.measure=[]")
    samples=[]
    for checkpoint in [5,25,50,75,100]:
        page.wait_for_function("n=>window.measure?.length>=n",arg=checkpoint,timeout=90000)
        session.send("HeapProfiler.collectGarbage")
        heap=session.send("Runtime.getHeapUsage")
        samples.append(round(heap["usedSize"]/1048576,2))
        print(checkpoint, samples[-1],"MiB",flush=True)
    runs=page.evaluate("measure.slice(0,100)")
    times=page.evaluate("frameTimes.slice(0,700)")
    for label, sample in [("6-25", times[35:175]), ("81-100", times[560:700])]:
        print("nights", label, "checkpoint median", round(median(sample),1),
              "p95", round(sorted(sample)[132],1), "ms", flush=True)
    print("simulation seconds",round(runs[-1]["clock"]),"routes",len({r["route"] for r in runs}),flush=True)
    assert all(sorted(r["route"].split(","))==list("012345") for r in runs)
    assert len({r["route"] for r in runs})>=12
    for key in ["textures","geometries","programs"]:
        readings=[r[key] for r in runs[5:]]
        print(key,min(readings),max(readings))
        assert max(readings)-min(readings)<=2
    assert samples[-1]-samples[0]<5
    assert len({r["seed"] for r in runs})==100
    shows=[r["ending"] for r in runs]
    assert all(a!=b for a,b in zip(shows,shows[1:]))
    assert all(len(set(shows[i:i+4]))==3 for i in range(len(shows)-3))
    print("finales", [shows.count(i) for i in range(3)])
    assert not errors,errors
    b.close()
