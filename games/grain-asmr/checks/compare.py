"""Compare the same ten gestures in one visible Edge window, in ABBA order."""
import json
import statistics
import subprocess
from playtest import GAME, URL, sync_playwright

BASE = "e9190d9"
original = {
    name: subprocess.check_output(["git", "show", f"{BASE}:{GAME.as_posix()}/{name}"]).decode()
    for name in ("main.js", "lens.js")
}


def load(route):
    response = route.fetch()
    name = route.request.url.split("?")[0].split("/")[-1]
    source = response.text()
    if before:
        # Keep Vite's rewritten module URLs but use the baseline hint export.
        marker = "const rand =" if name == "main.js" else "export function makeLens"
        imports = source[:source.index(marker)].replace("playHint", "orderLabel")
        source = imports + original[name][original[name].index(marker):]
    if name == "main.js":
        source = source.replace("const rand = Math.random,", "let seed=719;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),")
        source += "\n" + (GAME / "checks/turns.js").read_text()
    route.fulfill(response=response, body=source)


server = subprocess.Popen(["node", "node_modules/vite/bin/vite.js", "--host", "127.0.0.1",
                           "--strictPort", "--port", "24831"])
try:
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=False, args=["--window-size=1320,850"])
        try:
            page = browser.new_page(viewport={"width":1280,"height":720})
            page.route("**/grain-asmr/main.js*", load)
            page.route("**/grain-asmr/lens.js*", load)
            results = []
            for before in (True, False, False, True):
                assert server.poll() is None
                page.goto(URL)
                page.wait_for_function("window.turns && !document.querySelector('#play').disabled")
                result = page.evaluate("turns()")
                assert all(r["firstMs"] is not None and r["correctSideMs"] == r["firstMs"]
                           and r["endError"] < .02 for r in result["rows"])
                print(before, result["summary"], flush=True)
                results.append(dict(before=before, **result))
            (GAME / "evidence/canvas-paired.json").write_text(json.dumps(results, indent=2)+"\n")
            for version in (True, False):
                times = sorted(row["firstMs"] for run in results if run["before"] == version for row in run["rows"])
                print(version, statistics.mean(times), statistics.median(times), times[-2], times[-1])
        finally:
            browser.close()
finally:
    server.terminate()
    server.wait(timeout=10)
