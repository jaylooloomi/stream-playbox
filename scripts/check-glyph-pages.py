"""Run after VITE_BASE_PATH=/vtuber-playbox/ npm run build, from the repo root."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
import subprocess
import sys
from threading import Thread
from urllib.parse import urljoin, urlsplit

from playwright.sync_api import sync_playwright

PREFIX = "/vtuber-playbox/"


class Pages(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory="dist", **kwargs)

    def send_head(self):
        if not self.path.startswith(PREFIX):
            self.send_error(404)
            return None
        self.path = "/" + self.path[len(PREFIX):]
        return super().send_head()

    def log_message(self, *args):
        pass


def verify(base):
    subprocess.run([sys.executable, "-X", "utf8", "scripts/check-glyph-portal.py", base], check=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 640, "height": 480})
        page.set_default_timeout(20000)
        errors = []
        loaded = set()
        page.on("pageerror", lambda exc: errors.append(str(exc)))

        def response(r):
            if r.status >= 400:
                errors.append(f"{r.status} {r.url}")
            if r.ok and r.url.endswith(".mp3"):
                loaded.add(urlsplit(r.url).path)

        page.on("response", response)
        page.add_init_script("""Object.defineProperty(navigator, 'clipboard',
          {value:{writeText: async value => window.sharedMap = value}})""")
        game = urljoin(base, "games/living-pixels/")
        page.goto(game + "?seed=16&mode=lite")
        page.locator("#auto").click()
        page.locator("#mixOpen").click()
        for i in range(6):
            page.locator("#track").select_option(str(i))
            page.wait_for_function("""() => document.querySelector('#now').textContent ===
                document.querySelector('#track').selectedOptions[0].textContent""")
        assert loaded == {f"{PREFIX}glyph-music/{i}.mp3" for i in range(1, 7)}, loaded
        page.locator("#mixClose").click()
        page.locator("#options").click()
        page.locator("#share").click()
        link = page.evaluate("window.sharedMap")
        assert link.startswith(game + "?seed=16#quay="), link
        page.goto(link)
        page.wait_for_function("document.querySelector('#studio').textContent==='參觀布置'")
        assert not errors, errors
        browser.close()
        print("PASS: production subpath, six decoded tracks and shared layout")


def play(base):
    # These scenarios only use shipped controls. Dev-module instrumentation
    # (camera probes and accelerated nights) belongs in the Vite suite.
    for scenario, *options in [
        ("intro",), ("handoff",), ("decor-keys",), ("mixer",),
        ("star", "--phone", "--panel"), ("journal",), ("grove",),
    ]:
        print(f"Playing {scenario} on the production build", flush=True)
        subprocess.run(
            [sys.executable, "-X", "utf8", f"scripts/check-glyph-{scenario}.py", base, *options],
            check=True,
        )


if __name__ == "__main__":
    assert Path("dist/games/living-pixels/index.html").is_file(), "Build the portal first"
    with ThreadingHTTPServer(("127.0.0.1", 0), Pages) as server:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            base = f"http://127.0.0.1:{server.server_port}{PREFIX}"
            verify(base)
            if "--gameplay" in sys.argv:
                play(base)
        finally:
            server.shutdown()
