"""Compare dumpling builds fairly on a busy machine.

Every build stays open in its own tab of one visible Edge window. Tabs take
short turns in front, so each build meets the same background load. A single
long run per build mostly measures whatever else the computer was doing.
Usage: compare-dumpling.py DIST DIST ... [--rounds 12] [--seconds 4]
"""
import argparse
import statistics
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("dist", nargs="+")
    parser.add_argument("--rounds", type=int, default=12)
    parser.add_argument("--seconds", type=float, default=4)
    args = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge", headless=False)
        context = browser.new_context(viewport={"width": 1280, "height": 720})
        servers, pages = [], []
        for dist in args.dist:
            server = ThreadingHTTPServer(("127.0.0.1", 0), partial(Quiet, directory=dist))
            Thread(target=server.serve_forever, daemon=True).start()
            servers.append(server)
            page = context.new_page()
            page.add_init_script("""
              const r = requestAnimationFrame.bind(window); window.gaps = []; let last;
              const f = t => { if (last) gaps.push(t - last); last = t; r(f) }; r(f);
              window.takeGaps = () => { const g = gaps; gaps = []; last = 0; return g };""")
            page.goto(f"http://127.0.0.1:{server.server_port}/games/dumpling/?clean=1&quality=high")
            page.wait_for_timeout(5000)
            pages.append(page)
        turns = [[] for _ in pages]
        every = [[] for _ in pages]
        for turn in range(args.rounds):
            # Reverse every other round so slow drift cancels out.
            order = range(len(pages)) if turn % 2 == 0 else reversed(range(len(pages)))
            for i in order:
                pages[i].bring_to_front()
                pages[i].wait_for_timeout(600)
                pages[i].evaluate("takeGaps()")
                pages[i].wait_for_timeout(args.seconds * 1000)
                gaps = pages[i].evaluate("takeGaps()")
                every[i] += gaps
                turns[i].append(1000 * len(gaps) / sum(gaps))
        for i, dist in enumerate(args.dist):
            slow = sorted(every[i], reverse=True)[: max(1, len(every[i]) // 20)]
            ratio = statistics.median(a / b for a, b in zip(turns[i], turns[0]))
            print(f"{Path(dist).name:14} fps {1000 * len(every[i]) / sum(every[i]):6.2f}  slow5% {statistics.mean(slow):6.1f} ms"
                  f"  paired x{ratio:.2f}  turns {[round(t) for t in turns[i]]}", flush=True)
        browser.close()
        for server in servers:
            server.shutdown()


if __name__ == "__main__":
    main()
