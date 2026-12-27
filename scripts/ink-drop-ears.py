"""Render only the game's generated cues through the actual Web Audio graph."""

import json
import re
import runpy
import subprocess
import sys
from pathlib import Path

import numpy as np
from playwright.sync_api import sync_playwright
from scipy.io import wavfile

out = Path(sys.argv[2])
out.mkdir(exist_ok=True, parents=True)
root = Path(sys.argv[1])
qa = runpy.run_path("scripts/ink-drop-stream.py")
events = {
    "light": (0, 0, 0, 0, 0),
    "hard": (12, 0, 0, 0, 0),
    "single": (12, 1, 0, 0, 0),
    "triple": (12, 3, 2, 0, 0),
    "cancel": (12, 2, 0, 1, 0),
    "rise": (12, 0, 0, 0, 2),
}


def asset(req):
    url = req.request.url.split("?")[0]
    if url.startswith(qa["BASE"]):
        path = (root / url[len(qa["BASE"]) :]).resolve()
        if path.is_dir():
            path = path / "index.html"
        if root.resolve() in path.parents and path.is_file():
            return req.fulfill(path=str(path))
    qa["local_asset"](req)


def measure(file):
    log = (
        subprocess.run(
            [
                "ffmpeg",
                "-nostdin",
                "-hide_banner",
                "-i",
                str(file),
                "-af",
                "ebur128=peak=true",
                "-f",
                "null",
                "-",
            ],
            capture_output=True,
            check=True,
        )
        .stderr.decode(errors="replace")
        .split("Summary:")[-1]
    )
    return {
        k: float(re.search(r"\b" + token + r":\s+([-0-9.]+)", log)[1])
        for k, token in [("LUFS", "I"), ("dBTP", "Peak")]
    }


if __name__ == "__main__":
    metrics = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(channel="chrome", headless=False)
        page = b.new_page()
        page.context.route("**/*", asset)
        page.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
        for name, values in events.items():
            e = dict(zip(["travel", "lines", "sent", "blocked", "rise"], values))
            data = np.array(
                page.evaluate("e=>renderSample(e,0)", e), dtype=np.float32
            ).T
            file = out / (name + ".wav")
            wavfile.write(file, 48000, data)
            metrics[name] = measure(file)
            print(name, metrics[name], flush=True)
        if "--lead" in sys.argv:
            for margin in [100, -100, 99]:
                signal = np.array(
                    page.evaluate("margin=>renderSample({margin},0)", margin)
                )
                if margin == 99:
                    assert not signal.any()
                    continue
                side = int(margin < 0)
                assert np.linalg.norm(signal[side]) > 3 * np.linalg.norm(
                    signal[1 - side]
                )
                mono = signal.mean(axis=0)
                peaks = [
                    int(np.abs(np.fft.rfft(mono[t : t + 3840], n=48000)).argmax())
                    for t in [6240, 12000]
                ]
                assert (peaks[1] - peaks[0]) * margin > 0
                print(margin, peaks, flush=True)
                wavfile.write(
                    out / ("pink.wav" if side else "blue.wav"),
                    48000,
                    signal.T.astype(np.float32),
                )
        b.close()
    (out / "levels.json").write_text(json.dumps(metrics, indent=2))
