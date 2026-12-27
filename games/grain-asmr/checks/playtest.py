"""Run from repo root with Python Playwright, psutil, Edge and npm ci installed."""
import argparse
import json
import subprocess
import time
import urllib.request
from pathlib import Path

from playwright.sync_api import sync_playwright

GAME = Path("games/grain-asmr")
URL = "http://127.0.0.1:24831/games/grain-asmr/"


def instrument(route, probe):
    response = route.fetch()
    source = response.text()
    if probe == "timings":
        patches = {
            "function frame(now) {": "function frame(now) { markFrame();",
            "      advance();": "      const t=performance.now(); advance(); costs.sim+=performance.now()-t;",
            "  last = now;\n  draw();": "  last = now;\n  measuredDraw();",
        }
    elif probe == "stream":
        patches = {
            "function frame(now) {": "function frame(now) { frames++;",
            "      advance();": "      const t0=performance.now();advance();sampleStep(performance.now()-t0);",
            "function cue(kind, at = cursor) {": "function cue(kind, at = cursor) {events[kind]=(events[kind]||0)+1;",
        }
    else:
        patches = {
            "const rand = Math.random,": "let seed=719;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),",
        }
    for old, new in patches.items():
        assert source.count(old) == 1, old
        source = source.replace(old, new)
    check = (GAME / "checks" / (probe + ".js")).read_text(encoding="utf-8-sig")
    route.fulfill(response=response, body=source + "\n" + check)


def soak(browser, page):
    import psutil

    page.keyboard.press("m")
    page.mouse.click(300, 200)
    page.keyboard.press("h")
    page.wait_for_timeout(1500)
    cdp = browser.new_browser_cdp_session()
    rows = []
    page.evaluate("startStreamCheck()")
    start = time.monotonic()
    while time.monotonic() - start < 900:
        page.wait_for_timeout(15000)
        data = page.evaluate("stream()")
        private = sum(
            psutil.Process(r["id"]).memory_info().private
            for r in cdp.send("SystemInfo.getProcessInfo")["processInfo"]
            if r["type"] == "renderer" and psutil.pid_exists(r["id"])
        )
        data["rendererMiB"] = round(private / 1048576)
        rows.append(data)
        print(json.dumps(data), flush=True)
        assert data["clean"] and data["watch"] and data["active"] and data["sound"]
        assert data["resolution"] == [1280, 720] and "GT 710" in data["gpu"]
        assert data["invalid"] == 0
    return {"summary": rows[-1], "rows": rows}


def run(probe):
    server = subprocess.Popen([
        "node", "node_modules/vite/bin/vite.js", "--host", "127.0.0.1",
        "--strictPort", "--port", "24831",
    ])
    try:
        for _ in range(100):
            if server.poll() is not None:
                raise RuntimeError("The test server stopped")
            try:
                with urllib.request.urlopen(URL, timeout=1):
                    break
            except OSError:
                time.sleep(.2)
        else:
            raise RuntimeError("Vite did not start")

        with sync_playwright() as pw:
            browser = pw.chromium.launch(channel="msedge", headless=False, args=[
                "--window-size=1320,850", "--enable-precise-memory-info",
                "--window-position=-2600,0", "--disable-features=CalculateNativeWinOcclusion",
            ])
            try:
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                errors = []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.route("**/grain-asmr/main.js*", lambda route: instrument(route, probe))
                page.goto(URL + ("?clean=1&lock=1" if probe == "stream" else ""))
                page.wait_for_function(f"window.{probe} && !document.querySelector('#play').disabled")
                if probe == "timings":
                    page.keyboard.press("m")
                result = soak(browser, page) if probe == "stream" else page.evaluate(probe + "()")
                assert not errors, errors
                summary = result["summary"]
                print(json.dumps(summary), flush=True)
                (GAME / "evidence" / (probe + ".json")).write_text(
                    json.dumps(result, indent=2) + "\n", encoding="utf-8"
                )
                if probe == "timings":
                    assert summary["frames"] > 0
                elif probe == "turns":
                    assert len(result["rows"]) == 10
                    assert all(row["endError"] < .02 and row["firstMs"] is not None
                               and row["firstMs"] == row["correctSideMs"]
                               for row in result["rows"])
                elif probe == "stream":
                    assert summary["fps"] >= 45 and summary["p95"] <= 12.3
                    assert summary["round"] > 20 and summary["seconds"] >= 900
                else:
                    assert summary["lifted"] == 200 and summary["crossings"] == 0
                    assert summary["contacts"]["loose"] == summary["contacts"]["carried"] == 0
            finally:
                browser.close()
    finally:
        # Volta wraps node in a shim, so stop the whole tree.
        subprocess.run(["taskkill", "/T", "/F", "/PID", str(server.pid)], capture_output=True)
        server.wait(timeout=10)


if __name__ == "__main__":
    cli = argparse.ArgumentParser()
    cli.add_argument("probe", choices=("dense", "turns", "stream", "timings"))
    run(cli.parse_args().probe)
