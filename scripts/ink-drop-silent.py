"""Capture the three silent ten-second questions from a local Pages build.

Use --before only with the original 74c8c77 build. No test hook ships to players.
"""

import argparse
import runpy
import time
from pathlib import Path

from playwright.sync_api import sync_playwright

qa = runpy.run_path(str(Path(__file__).with_name("ink-drop-stream.py")))
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("output", type=Path)
parser.add_argument("--before", action="store_true")
parser.add_argument("--previous", action="store_true", help="Replay 43e29c1 fixtures")
args = parser.parse_args()

# Same seed, attacker's piece and opponent. The two clocks differ.
samples = [
    ("A", 40, 23240, 33000),
    ("B", 44, 15540, 22280),
    ("C", 73, 27120, 38420),
]
if not (args.before or args.previous):
    samples = [
        ("A", 55, None, 28340),
        ("B", 44, None, 17580),
        ("C", 54, None, 38020),
    ]
clock = """
let now=0, queue=[];
performance.now=()=>now;
window.requestAnimationFrame=f=>queue.push(f);
window.step=n=>{
  while(n>0){
    const dt=Math.min(n,100);
    now+=dt;
    n-=dt;
    queue.splice(0).forEach(f=>f(now));
  }
};
"""


def fixed_seed(seed):
    def route(request):
        url = request.request.url
        if url.startswith(qa["BASE"] + "assets/inkDrop-") and url.endswith(".js"):
            src = (qa["ROOT"] / "assets" / url.split("/")[-1]).read_text("utf8")
            init = "Math.floor(Math.random()*4294967296)"
            assert src.count(init) == 1, "Inspect the new build's seed initializer"
            request.fulfill(
                content_type="application/javascript", body=src.replace(init, str(seed))
            )
        else:
            qa["local_asset"](request)

    return route


with sync_playwright() as p:
    browser = p.chromium.launch(
        channel="chrome", headless=False, args=["--window-size=1000,660"]
    )
    for folder, seed, t0, t1 in samples:
        dest = args.output / folder
        dest.mkdir(parents=True)
        page = browser.new_page(viewport={"width": 768, "height": 432})
        page.route("**/*", fixed_seed(seed))
        page.add_init_script(clock)
        page.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
        page.evaluate("t=>step(t)", (t0 if args.before else t1) - 5000)
        start = time.monotonic()
        for i in range(21):
            if i:
                page.wait_for_timeout(
                    max(0, 1000 * (start + i * 0.5 - time.monotonic()))
                )
                page.evaluate("step(500)")
            page.screenshot(path=str(dest / f"{i:02d}.jpg"), quality=91)
            if i in [10, 20]:
                print(
                    folder,
                    i,
                    page.locator(".stats").inner_text(),
                    page.locator(".message").all_text_contents(),
                    flush=True,
                )
            if not args.before and i == 10:
                routes = page.locator(".route").all_text_contents()
                expected = {
                    "A": ["", "◀◀ 2 行"],
                    "B": ["▶ 1 行", ""],
                    "C": ["▶▶ 2 行", ""],
                }
                assert routes == expected[folder], routes
        page.close()
    browser.close()
