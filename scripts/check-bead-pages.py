"""Serve a production build only under its GitHub Pages prefix, then run the browser suite."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from runpy import run_path
from threading import Thread

PREFIX = "/vtuber-playbox/"
ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"


class Pages(SimpleHTTPRequestHandler):
    def do_GET(self):
        if not self.path.startswith(PREFIX):
            return self.send_error(404)
        self.path = self.path[len(PREFIX) - 1:]
        super().do_GET()

    def log_message(self, *args):
        pass


if __name__ == "__main__":
    if PREFIX + "assets/" not in (DIST / "games/bead-pen/index.html").read_text(encoding="utf8"):
        raise SystemExit("Build with VITE_BASE_PATH=/vtuber-playbox/ first.")
    verify = run_path(str(ROOT / "scripts/check-bead-pen.py"))["verify"]
    with ThreadingHTTPServer(("127.0.0.1", 0),
                             lambda *args: Pages(*args, directory=str(DIST))) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            verify(f"http://127.0.0.1:{server.server_port}{PREFIX}")
        finally:
            server.shutdown()
    print("Production Pages browser checks passed")
