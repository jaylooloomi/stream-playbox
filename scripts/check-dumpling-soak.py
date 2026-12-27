"""Measure uninterrupted real-time playback of the production dumpling table."""
import argparse
import json
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


def measure(browser, url, minutes):
    page = browser.new_page(viewport={"width": 960, "height": 600})
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    cdp = page.context.new_cdp_session(page)
    cdp.send("Performance.enable")
    page.goto(url + "?clean=1")
    page.wait_for_selector("#dish:not(:empty)", state="attached")
    page.evaluate(r"""() => {
        const canvas = document.querySelector('canvas');
        const dish = document.querySelector('#dish');
        let last = performance.now(), samples = [], losses = 0, hidden = 0;
        canvas.addEventListener('webglcontextlost', () => losses++);
        document.addEventListener('visibilitychange', () => { if (document.hidden) hidden++ });
        function tick() {
            const now = performance.now();
            samples.push(now - last);
            last = now;
            requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        window.sampleTable = () => {
            const frames = samples.sort((a,b) => a-b);
            samples = [];
            const at = q => +(frames[Math.floor(q * frames.length)] || 0).toFixed(2);
            return {piece:Number(dish.textContent.match(/(\d+) 顆$/u)[1]),
                frames:frames.length, median_ms:at(.5), p95_ms:at(.95),
                pixels:canvas.width * canvas.height, losses, hidden};
        };
    }""")
    start = time.monotonic()
    previous = 0
    for minute in range(minutes + 1):
        time.sleep(max(0, start + minute * 60 - time.monotonic()))
        row = page.evaluate("sampleTable()")
        metrics = {m["name"]: m["value"] for m in cdp.send("Performance.getMetrics")["metrics"]}
        row.update(minute=minute, seconds=round(time.monotonic()-start, 1),
                   heap_mib=round(metrics["JSHeapUsedSize"] / 1048576, 2),
                   nodes=metrics["Nodes"], listeners=metrics["JSEventListeners"])
        print(json.dumps(row), flush=True)
        assert not errors and not row["losses"] and not row["hidden"], errors
        assert row["piece"] > previous, "Playback stalled"
        previous = row["piece"]
    page.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--minutes", type=int, default=30)
    args = parser.parse_args()
    if args.minutes < 1:
        parser.error("Use at least one minute")
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "games/dumpling/index.html").exists(), "Run npm run build first"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="msedge")
            measure(browser, f"http://127.0.0.1:{server.server_port}/games/dumpling/", args.minutes)
            browser.close()
        finally:
            server.shutdown()
