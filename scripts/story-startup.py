"""Exercise the mobile English custom story startup with real production chunks.

Serve a Vite build and run PLAYBOX_URL=http://localhost:8791/vtuber-playbox/ \
python scripts/story-startup.py. Only the specified reader request is disrupted.
"""
import os
import shutil
from time import monotonic
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


BASE = os.environ["PLAYBOX_URL"].rstrip("/") + "/"

# Observe the visible retry UI and the narrator's original Web Audio samples.
OBSERVER = """() => {
  const state = window.startup = {};
  new MutationObserver(() => {
    const panel = document.querySelector('#book-loading');
    if (!panel) return;
    state.opened ??= performance.now();
    if (panel.querySelector('button')?.offsetWidth)
      state.offered ??= performance.now();
  }).observe(document, {attributes:true, attributeFilter:['hidden'], childList:true, subtree:true});
  const read = AnalyserNode.prototype.getFloatTimeDomainData;
  AnalyserNode.prototype.getFloatTimeDomainData = function(samples) {
    read.call(this, samples);
    const sub = document.querySelector('#subtitle');
    if (this.context.state !== 'running' || !sub?.offsetWidth) return;
    if (samples.some(x => Math.abs(x) > .01) && sub.textContent)
      state.spoken ??= sub.textContent;
  };
}"""


def check(browser, mode):
    page = browser.new_page(
        viewport={"width": 390, "height": 900}, is_mobile=True, has_touch=True,
        locale="zh-TW", reduced_motion="reduce", service_workers="block",
    )
    page.set_default_timeout(35000)
    page.add_init_script(f"({OBSERVER})()")
    retries = []
    page.on("framenavigated", lambda f: retries.append(f.url) if "bookRetry=1#" in f.url else None)
    failures = 0
    pending = []
    released = False

    def disrupt(route):
        nonlocal failures
        if released or (mode == "css" and failures):
            route.continue_()
        elif mode == "slow":
            pending.append(route)
        else:
            failures += 1
            route.abort("connectionreset")

    page.route("**/reader-*." + ("css" if mode == "css" else "js"), disrupt)
    tap = page.tap
    try:
        page.goto(BASE + "paper-tales/?lang=en#paper-1", wait_until="domcontentloaded")
        tap(".tales-actions button")
        tap(".templates button:nth-child(8)")
        page.fill("#atelier [name=child]", "小葵")
        tap("#atelier [name=pal][value=小熊] + span")
        page.fill("#atelier [name=cover]", "Starlight")
        tap("#atelier .coat-set label:nth-of-type(3)")
        start = monotonic()
        tap("#atelier [type=submit]")
        if mode != "css":
            page.wait_for_selector("#book-loading button")
            assert page.inner_text("#book-loading button") == "Reload"
            assert page.inner_text("#book-loading a") == "Library"
            assert page.evaluate("!!sessionStorage.getItem('tales-draft:' + location.pathname)")
            released = True
            if mode == "blocked":
                assert failures and len(retries) == 1, (failures, retries)
                tap("#book-loading button")
            else:
                delay = page.evaluate("startup.offered - startup.opened")
                assert pending and not retries and 7900 <= delay < 12000, delay
                print(f"slow: retry offered after {delay:.0f}ms", flush=True)
                for route in pending:
                    route.continue_()

        page.wait_for_selector("#studioOpen")
        if mode == "css":
            assert failures == 1 and len(retries) == 1, (failures, retries)
        ready = monotonic() - start
        assert urlsplit(page.url).path.endswith("/games/paper-history/")
        assert "bookRetry" not in page.url and not urlsplit(page.url).fragment
        assert page.inner_text("h1") == "Starlight"
        assert not page.evaluate("sessionStorage.getItem('tales-draft:' + location.pathname)")
        tap("#studioOpen")
        assert page.input_value("#wizard [name=child]") == "小葵"
        assert page.is_checked("#wizard [name=pal][value=小熊]")
        assert page.is_checked("#wizard [name=coat][value=blue]")
        tap("#studioSheet .sheetClose")
        tap("#speak")
        page.wait_for_function("!!startup.spoken")
        assert page.evaluate("startup.spoken") == "Xiaokui."
        print(f"PASS {mode}: reader ready in {ready:.2f}s, draft and spoken caption verified", flush=True)
    finally:
        page.close()


if __name__ == "__main__":
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=shutil.which("chromium"))
        for mode in ("css", "blocked", "slow"):
            check(browser, mode)
        browser.close()
