"""Fast-forward tours on a Vite server. Check the hat stays clear of each lamp
from the moment it lights until 1.5 seconds later.

Also reports night lengths and the longest wait between lamp or night events.
"""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
nights = int(sys.argv[2]) if len(sys.argv) > 2 else 60
with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 270})
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    def hook(route):
        response = route.fetch()
        source = response.text().replace("\r", "")
        for token, new in [
            ("      l.on = true;", """      l.on = true;
      // Sideways distance along the camera axis, in hat widths, edge to edge.
      window.recent={l,at:clock,gap:Infinity};window.stops.push(window.recent);"""),
            ("  const steps = Math.max(1, Math.ceil(dt / 0.06));", """
      for(let i=0;window.stops&&i<900;i++){
        const n=night,w=seed&3,lit=lights.filter(l=>l.on).length;
        clock+=1/60; walk(1/60); window.wait+=1/60; window.length+=1/60;
        const s=window.recent;
        if(s&&clock-s.at<1.5&&night===n){
          // Clear means beside the hat, or well above it on screen.
          const dx=s.l.x-pos.x,dz=s.l.z-pos.z;
          const beside=Math.abs(26*dx-6*dz)/26.68-.84-.42;
          const above=-.12-.616*dz-.52-.45;
          s.gap=Math.min(s.gap,Math.max(beside,above)/1.69);
        }
        // Seconds spent with the traveller and any lamp head on top of each other.
        const hit=!win&&lights.some(l=>{const dx=l.x-pos.x,dz=l.z-pos.z,up=-.616*dz;
          return Math.abs(26*dx-6*dz)/26.68<1.26&&up<1.09&&up>-2.4});
        if(hit){window.hidden+=1/60;if(!window.hit)window.passes++}
        window.hit=hit;
        // Ease the speed as the real loop does near the last lamp.
        const f=lit===5&&!win?tour.find(unlit):null;
        hush+=((f?1-T.MathUtils.smoothstep(Math.hypot(f.x-pos.x,f.z-pos.z),2,7):0)-hush)*.05;
        if(night!==n){window.nights.push({length:window.length,ending,weather:w});window.length=0}
        if(night!==n||lights.filter(l=>l.on).length!==lit){window.waits.push(window.wait);window.wait=0}
      }
      const steps = window.stops ? 0 : Math.max(1, Math.ceil(dt / 0.06));"""),
        ]:
            assert source.count(token) == 1, token
            source = source.replace(token, new)
        route.fulfill(response=response, body=source)
    page.route("**/living-pixels/main.js*", hook)
    page.add_init_script("window.stops=[];window.nights=[];window.waits=[];window.wait=0;window.length=0;window.hidden=0;window.passes=0")
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite&clean=1"))
    page.wait_for_function("n=>window.nights.length>=n", arg=nights, timeout=90000)
    stops, waits, log = page.evaluate("[stops.slice(0,-1).map(({gap})=>({gap})),waits,nights]")
    hidden, passes = page.evaluate("[window.hidden,window.passes]")
    lengths = [n["length"] for n in log]
    gaps = sorted(s["gap"] for s in stops)
    print("stops", len(stops), "gap min %.2f median %.2f" % (gaps[0], gaps[len(gaps)//2]),
          "under 0.5:", sum(g < .5 for g in gaps))
    print("night min %.1f mean %.1f max %.1f" % (min(lengths), sum(lengths)/len(lengths), max(lengths)),
          "longest wait %.1f" % max(waits))
    print("first ten", [(round(n["length"], 1), n["weather"], n["ending"]) for n in log[:10]])
    print("lamp overlaps %d, %.1f s of %.0f s" % (passes, hidden, sum(lengths)))
    assert not errors, errors
    assert hidden < .03*sum(lengths), "lamps cover the traveller too often"
    assert gaps[0] >= .5 and max(waits) < 15
    print("PASS")
    browser.close()
