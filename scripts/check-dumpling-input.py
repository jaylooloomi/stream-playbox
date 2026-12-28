"""Measure keyboard and emulated touch feedback in a production Edge build."""
import json
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from statistics import median
from threading import Thread

from playwright.sync_api import sync_playwright


def measure(browser, url, touch):
    page = browser.new_page(viewport={"width": 960, "height": 600}, has_touch=touch)
    errors = []
    page.on("pageerror", lambda exc: errors.append(str(exc)))
    page.goto(url + "?quality=low&order=R100761")
    page.wait_for_selector("#guide:visible")
    page.evaluate("""eventName => {
        const results = window.samples = [];
        const score = document.querySelector('#score');
        const track = document.querySelector('#guideTrack');
        const cursor = document.querySelector('#guideCursor');
        const marker = document.querySelector('#landing .timingCursor');
        const value = () => parseInt(score.textContent, 10);
        window.addEventListener(eventName, e => {
            const rect = track.getBoundingClientRect();
            const x = cursor.getBoundingClientRect().left + cursor.offsetWidth / 2;
            const center = parseFloat(getComputedStyle(track, '::after').left);
            const distance = Math.abs(x - rect.left - center) / rect.width;
            const before = value();
            const row = {start:e.timeStamp, distance, duration:null};
            results.push(row);
            const updated = new MutationObserver(() => {
                updated.disconnect();
                row.dom = performance.now() - row.start;
                row.points = value() - before;
                row.offset = marker.getBoundingClientRect().left + marker.offsetWidth / 2 - x;
            });
            updated.observe(score, {childList:true, characterData:true, subtree:true});
        }, true);
        // Event Timing rounds durations and may omit events shorter than 16 ms.
        new PerformanceObserver(list => {
            for (const e of list.getEntries()) {
                if (e.name !== eventName) continue;
                const row = results.find(r => Math.abs(r.start - e.startTime) < 1);
                if (row) row.duration = e.duration;
            }
        }).observe({type:'event', durationThreshold:16});
    }""", "pointerdown" if touch else "keydown")
    for i in range(12):
        page.wait_for_selector("#guide:visible")
        page.wait_for_timeout(220 + (i % 4) * 95)
        if touch:
            page.tap("#tap")
        else:
            page.keyboard.press("Space")
        page.wait_for_selector("#guide", state="hidden")
    page.wait_for_selector("#receipt:visible")
    page.wait_for_timeout(500)
    rows = page.evaluate("window.samples")
    assert len(rows) == 12 and not errors, (rows, errors)
    for row in rows:
        assert abs(row["offset"]) < 1, row
        # Allow subpixel CSS rounding only at the grading boundaries.
        d = row["distance"]
        if min(abs(d - .06), abs(d - .14)) > .001:
            assert row["points"] == (100 if d <= .06 else 70 if d <= .14 else 20), row
    durations = [r["duration"] for r in rows if r["duration"] is not None]
    print(json.dumps(dict(
        input="touch" if touch else "keyboard", total=len(rows),
        dom_median_ms=round(median(r["dom"] for r in rows), 2),
        max_offset_px=round(max(abs(r["offset"]) for r in rows), 3),
        event_ms=[r["duration"] for r in rows],
        observed_median_ms=median(durations) if durations else None,
    )), flush=True)
    page.close()


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    assert (dist / "games/dumpling/index.html").exists(), "Run npm run build first"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="msedge")
            for touch in (False, True):
                measure(browser, f"http://127.0.0.1:{server.server_port}/games/dumpling/", touch)
            browser.close()
        finally:
            server.shutdown()
