"""Exercise the single-file build without any HTTP server or network."""
import argparse
from pathlib import Path
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[1]


def check(browser, url):
    context = browser.new_context(offline=True, viewport={"width": 800, "height": 500})
    errors = []
    context.on("request", lambda r: errors.append(r.url[:100]) if r.url.startswith("http") else None)
    page = context.new_page()
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""window.loops = 0;
        const start = AudioBufferSourceNode.prototype.start;
        AudioBufferSourceNode.prototype.start = function(...args) {
            if (this.loop && this.buffer.duration > 1) loops++;
            return start.apply(this,args);
        };
        Object.defineProperty(navigator, 'clipboard', {value: {
            writeText: async text => {window.copied = text;}
        }});""")
    page.goto(url)
    page.wait_for_selector("#dish:not(:empty)", timeout=12000)
    page.click("#sound")
    page.wait_for_function("loops === 2")
    for count, name in enumerate(["tea", "moon", "market", "rain"], 3):
        page.select_option("#track", name)
        page.wait_for_function("n => loops === n", arg=count)
    page.keyboard.press("Escape")
    page.click("#join")
    page.fill("#orderCode", "R100761")
    page.keyboard.press("Enter")
    for _ in range(12):
        page.wait_for_selector("#guide:visible")
        page.keyboard.press("Space")
        page.wait_for_selector("#guide", state="hidden")
    page.wait_for_selector("#receipt:visible")
    page.click("#copy")
    assert page.evaluate("window.copied") == "R100761"
    page.evaluate("() => { navigator.clipboard.writeText = async () => {throw Error()} }")
    page.click("#copy")
    page.wait_for_selector("#shareDialog[open]")
    assert page.input_value("#shareLink") == "R100761"
    print(page.inner_text("#summary"), flush=True)
    page.close()
    fallback = context.new_page()
    fallback.on("pageerror", lambda e: errors.append(str(e)))
    fallback.add_init_script("""const get = HTMLCanvasElement.prototype.getContext;
        HTMLCanvasElement.prototype.getContext = function(type,...args) {
            return type === "webgl2" ? null : get.call(this,type,...args);
        };""")
    fallback.goto(url)
    fallback.wait_for_selector("#preview:visible")
    with fallback.expect_download() as download:
        fallback.click("#preview")
    assert download.value.path().read_bytes() == (root / "docs/dumpling-preview.mp4").read_bytes()
    assert not errors, errors
    context.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("html", nargs="?", type=Path, default=root / "offline.local/dumpling.html")
    args = parser.parse_args()
    if not args.html.is_file():
        parser.error("Build the offline game or pass the extracted dumpling.html path")
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel="msedge")
        check(browser, args.html.resolve().as_uri())
        browser.close()
        print("Offline table, six audio loops, scoring, code-only sharing and video passed.")
