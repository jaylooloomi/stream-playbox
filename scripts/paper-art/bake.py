"""Run with a checkout of xikhar/papercraft d47993e as argv[1]. No network."""

import re, sys, shutil, base64
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(sys.argv[1]) / "skills/papercraft/assets"
dest = Path("public/paper")
dest.mkdir(exist_ok=True)
with sync_playwright() as w:
    b = w.chromium.launch(executable_path=shutil.which("chromium"))
    t = b.new_page()

    def route(r):
        path = r.request.url.split("paper.local/")[1]
        if not path:
            return r.fulfill(body="<meta charset=utf-8>", content_type="text/html")
        f = Path(__file__).with_name("print.js") if path == "print.js" else root / path
        r.fulfill(path=f, content_type="text/javascript")

    t.route("http://paper.local/**", route)
    t.goto("http://paper.local/")
    t.on("console", lambda m: print(m.text[:150], flush=True))
    extra = "--extra" in sys.argv
    names = t.evaluate(
        """async only=>{window.art=await import('/print.js');return art.start(only)}""",
        extra,
    )
    print("printed", len(names), flush=True)

    def save(name, url):
        (dest / (name + ".webp")).write_bytes(base64.b64decode(url.split(",")[1]))

    runtime = Path("src/paper/stage.js").read_text()
    for name in names:
        if not re.search(r"\b" + name + r"\b", runtime):
            continue
        save(name, t.evaluate("id=>art.card(id)", name))
    for n in [] if extra else range(1, 25):
        save("world" + str(n), t.evaluate("n=>art.world(n)", n))
    b.close()
