"""Split dumpling frame time into GPU passes and game CPU, beside system load.

Runs the production build in a visible Edge window at 1280x720. Each row covers
one window: frame rate, median milliseconds per GPU pass, the game's own script
time and how busy every processor on the machine was.
"""
import argparse
import ctypes
import json
import statistics
import time
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

PROBE = r"""(timers) => {
  const P = WebGL2RenderingContext.prototype;
  const data = window.__probe = {rows: {}, gaps: [], script: [], gpu: '', disjoint: 0};
  const pending = [], pool = [];
  let gl, ext, active, target = null, drawn = 0;
  const end = () => { if (active) { gl.endQuery(ext.TIME_ELAPSED_EXT); pending.push(active); active = null; } };
  const begin = name => {
    if (!ext) return;
    end();
    const q = pool.pop() || gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, q);
    active = {q, name, frame: data.gaps.length};
  };
  const get = HTMLCanvasElement.prototype.getContext;
  HTMLCanvasElement.prototype.getContext = function(type, ...rest) {
    const ctx = get.call(this, type, ...rest);
    if (type === 'webgl2' && ctx && !gl) {
      gl = ctx;
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      data.gpu = gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER);
      if (timers) ext = gl.getExtension('EXT_disjoint_timer_query_webgl2');
      data.timers = !!ext;
      window.__canvas = this;
    }
    return ctx;
  };
  if (timers) {
    const bind = P.bindFramebuffer;
    P.bindFramebuffer = function(t, fb) {
      const r = bind.call(this, t, fb);
      if (this === gl) { target = fb; drawn = 0; begin(fb ? 'offscreen' : 'backdrop'); }
      return r;
    };
    for (const name of ['drawElements', 'drawArrays', 'drawElementsInstanced', 'drawArraysInstanced']) {
      const draw = P[name];
      P[name] = function(...args) {
        if (this === gl && !target && ++drawn === 2) begin('live');
        return draw.apply(this, args);
      };
    }
  }
  const raf = window.requestAnimationFrame.bind(window);
  let last;
  window.requestAnimationFrame = callback => raf(now => {
    const from = performance.now();
    callback(now);
    end();
    data.script.push(performance.now() - from);
  });
  const watch = now => {
    if (last !== undefined) data.gaps.push(now - last);
    last = now;
    if (ext) {
      if (gl.getParameter(ext.GPU_DISJOINT_EXT)) { data.disjoint++; pending.length = 0; }
      while (pending.length && gl.getQueryParameter(pending[0].q, gl.QUERY_RESULT_AVAILABLE)) {
        const {q, name, frame} = pending.shift();
        const ms = gl.getQueryParameter(q, gl.QUERY_RESULT) / 1e6;
        const row = data.rows[name] ??= {};
        row[frame] = (row[frame] || 0) + ms;
        pool.push(q);
      }
    }
    raf(watch);
  };
  raf(watch);
  window.takeProbe = () => {
    const out = {gaps: data.gaps, script: data.script, gpu: {}, disjoint: data.disjoint};
    for (const k in data.rows) out.gpu[k] = Object.values(data.rows[k]);
    data.gaps = []; data.script = []; data.rows = {};
    return out;
  };
}"""


class Load:
    """Whole-machine processor use from GetSystemTimes. No child process."""
    def __init__(self):
        self.last = self.read()

    def read(self):
        t = [ctypes.c_ulonglong() for _ in range(3)]
        ctypes.windll.kernel32.GetSystemTimes(*map(ctypes.byref, t))
        return [v.value for v in t]

    def take(self):
        now = self.read()
        idle, kernel, user = (b - a for a, b in zip(self.last, now))
        self.last = now
        return round(100 * (1 - idle / max(1, kernel + user)), 1)


def summary(gaps):
    slow = sorted(gaps, reverse=True)[: max(1, -(-len(gaps) // 20))]
    return round(1000 * len(gaps) / sum(gaps), 2), round(sum(slow) / len(slow), 1)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--seconds", type=int, default=60, help="per style")
    parser.add_argument("--window", type=int, default=10)
    parser.add_argument("--styles", default="crescent,pouch,rolled")
    parser.add_argument("--no-timers", action="store_true")
    parser.add_argument("--out")
    parser.add_argument("--dist", default=str(Path(__file__).resolve().parents[1] / "dist"))
    args = parser.parse_args()
    handler = partial(SimpleHTTPRequestHandler, directory=args.dist)
    handler.log_message = lambda *a: None
    rows, every = [], []
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = pw.chromium.launch(channel="msedge", headless=False)
        try:
            for style in args.styles.split(","):
                page = browser.new_page(viewport={"width": 1280, "height": 720})
                page.add_init_script(f"({PROBE})({json.dumps(not args.no_timers)})")
                query = "" if style == "mix" else f"&style={style}"
                page.goto(f"http://127.0.0.1:{server.server_port}/games/dumpling/?clean=1&quality=high{query}")
                page.wait_for_selector("#dish:not(:empty)", state="attached")
                time.sleep(5)
                page.evaluate("takeProbe()")
                print(style, page.evaluate("[__probe.gpu, __probe.timers, __canvas.width, __canvas.height, document.querySelector('#method').value]"), flush=True)
                load = Load()
                for _ in range(args.seconds // args.window):
                    page.wait_for_timeout(args.window * 1000)
                    got = page.evaluate("takeProbe()")
                    every += got["gaps"]
                    fps, slow = summary(got["gaps"])
                    row = dict(style=style, fps=fps, slow5=slow, load=load.take(),
                               script=round(statistics.median(got["script"]), 2),
                               **{k: round(statistics.median(v), 2) for k, v in got["gpu"].items() if v})
                    rows.append(row)
                    print(json.dumps(row), flush=True)
                page.close()
        finally:
            browser.close()
            server.shutdown()
    print("total", summary(every))
    if args.out:
        Path(args.out).write_text(json.dumps(dict(total=summary(every), rows=rows), indent=1))


if __name__ == "__main__":
    main()
