"""Measure CPU cost of rebuilding 50 seeded nights, excluding drawing."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys
from statistics import median

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 320})
    def instrument(route):
        response = route.fetch()
        route.fulfill(response=response, body=response.text() + """
window.profileReset = () => {
  const times = [], scenes = [];
  for (let i=0;i<55;i++) {
    const start = performance.now();
    reset();
    if (i>=5) times.push(performance.now()-start);
    scenes.push(world.children.filter(o=>o.isInstancedMesh).map(o=>o.count));
  }
  return {times, scenes};
};
""")
    page.route("**/games/living-pixels/main.js*", instrument)
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?mode=lite&seed=16"))
    data=page.evaluate("profileReset()")
    times=data["times"]
    print("median", round(median(times),2), "p95", round(sorted(times)[47],2), "ms")
    print("instances",sum(sum(s) for s in data["scenes"]),data["scenes"][0])
    browser.close()
