"""Capture real settled scenes from the local Vite server for all catalog cards."""

from pathlib import Path
from playwright.sync_api import sync_playwright
import shutil, os, sys

base = os.getenv("ART_URL", "http://127.0.0.1:7412/")
dest = Path("public/portal/paper")
with sync_playwright() as w:
    b = w.chromium.launch(executable_path=shutil.which("chromium"))
    t = b.new_page(viewport=dict(width=1016, height=880), reduced_motion="reduce")
    t.set_default_timeout(90000)
    errors = []
    t.on("pageerror", lambda error: errors.append(str(error)))
    t.on("response", lambda r: errors.append(r.url) if r.status >= 400 else None)
    for d in sorted(Path("games").glob("paper-*")):
        slug = d.name[6:]
        if sys.argv[1:] and slug not in sys.argv[1:]:
            continue
        t.goto(base + str(d) + "/")
        t.wait_for_selector(".slot1")
        t.evaluate(
            "Promise.all([...document.querySelectorAll('#stage img')].map(i=>i.decode()))"
        )
        t.locator("#stage").screenshot(
            path=dest / (slug + ".jpg"), quality=93, type="jpeg"
        )
        print(slug, flush=True)
    assert not errors, errors
    b.close()
