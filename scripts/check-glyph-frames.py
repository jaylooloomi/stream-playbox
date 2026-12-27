"""Profile a fixed path in Vite. Frame times are wall time, movement is fixed."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
from statistics import mean, median
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 800, "height": 450})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("console", lambda m: errors.append(m.text) if m.type=="error" else None)
    def profile(route):
        response = route.fetch()
        source = response.text()
        if mode == "no-mirror":
            source = source.replace("river(cam, clock, lite || studio.active || reduceMotion, budget.mirror)", "river(cam, clock, true, false)").replace("budget.shadow", "true")
        if mode == "no-shadows":
            source = source.replace("lighting(lights, clock, lite || studio.active, budget.shadow)", "lighting(lights, clock, true, false)").replace("budget.mirror", "true")
        token = "  const dt = last ?"
        assert token in source
        source = source.replace(token, """  r.info.autoReset = false;
  window.glyphSamples ??= [];
  if(last) glyphSamples.push([ms-last,r.info.render.calls,r.info.render.triangles]);
  r.info.reset();
  const dt = 1/15; // """)
        route.fulfill(response=response, body=source)
    page.route("**/living-pixels/main.js*",profile)
    for mode in sys.argv[2:] or ["lite","full"]:
        quality = "lite" if mode == "lite" else "full"
        page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode="+quality))
        page.wait_for_function("window.glyphSamples?.length>=80",timeout=120000)
        samples=page.evaluate("glyphSamples.slice(10,80)")
        times,calls,triangles=map(list,zip(*samples))
        assert not errors, errors
        assert min(triangles)>0
        print(mode, "fps %.1f median %.1f p95 %.1f worst %.1f ms calls %.1f triangles %.0f" %
              (1000/mean(times), median(times), sorted(times)[66],max(times),mean(calls),mean(triangles)),flush=True)
    browser.close()
