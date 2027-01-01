"""Test creation through the first spoken line in Chromium, without mocking assets.

Run from the repository root with PLAYBOX_URL pointing at the built site.
Optional STORY_BOOK=8 STORY_LANG=en narrows this to two viewport smoke tests.
Each case uses fresh storage/cache. JSON evidence is written under STORY_OUTPUT.
"""
import asyncio
import json
import os
from pathlib import Path
import re
import shutil
from time import monotonic
from urllib.parse import urlsplit

from playwright.async_api import async_playwright


BASE = os.getenv("PLAYBOX_URL", "http://localhost:8756/").rstrip("/") + "/"
OUT = Path(os.getenv("STORY_OUTPUT", "/tmp/atelier-playback"))
BOOKS = {
    int(re.search(r'data-id="(\d+)"', f.read_text())[1]): f.parent.name
    for f in Path("games").glob("paper-*/index.html")
}
assert sorted(BOOKS) == list(range(1, 21))
LANGS = ("zh-TW", "en", "ja", "ko")
CAST = json.loads(Path("src/paper/leads/0.json").read_text())

# Observe the waveform already sampled by the narrator, with the associated
# visible caption. Do not substitute a voice, change the clock or mock fetch.
MONITOR = """() => {
  const log = window.voiceEvidence = {samples:0};
  const now = () => Math.round(performance.now());
  document.addEventListener('click', e => {
    if (e.target.closest('#speak')) log.play = now();
  }, true);
  const read = AnalyserNode.prototype.getFloatTimeDomainData;
  AnalyserNode.prototype.getFloatTimeDomainData = function(buffer) {
    read.call(this, buffer);
    if (log.play == null || this.context.state !== 'running') return;
    const sub = document.getElementById('subtitle');
    if (!sub?.offsetWidth || !sub.textContent) return;
    const rms = Math.sqrt(buffer.reduce((sum,x)=>sum+x*x,0)/buffer.length);
    if (rms > .003) {
      if (!log.samples) {
        log.first = now();
        log.caption = sub.textContent;
      }
      if (log.caption === sub.textContent) {
        log.samples++;
        log.peakRms = Math.max(log.peakRms || 0, rms);
      }
    }
  };
}"""

TIMINGS = """() => {
  const nav = performance.getEntriesByType('navigation')[0];
  const scripts = performance.getEntriesByType('resource')
    .filter(e => /[.](js|css)([?]|$)/.test(e.name)).sort((a,b)=>b.duration-a.duration);
  return {ttfb: Math.round(nav.responseStart), response: Math.round(nav.responseEnd),
    domInteractive: Math.round(nav.domInteractive), ready: Math.round(performance.now()),
    slowest: scripts.slice(0,5).map(e=>[new URL(e.name).pathname,
        Math.round(e.startTime), Math.round(e.duration), e.transferSize])};
}"""


async def check(browser, n, lang, width):
    mobile = width < 800
    ident = f"{n:02}-{lang}-{width}"
    page = await browser.new_page(viewport={"width": width, "height": 900},
                                  locale=lang, is_mobile=mobile, has_touch=mobile)
    page.set_default_timeout(35000)
    click = page.tap if mobile else page.click
    result = {"id": ident, "errors": [], "resourcesFailed": [], "elapsedMs": {}}
    started = monotonic()

    def stamp(key):
        result["elapsedMs"][key] = round((monotonic() - started) * 1000)

    pending = {}

    def begin_request(request):
        if request.url.startswith("http"):
            pending[request] = monotonic()

    def failed(url, reason):
        if url.startswith("http"):
            result["resourcesFailed"].append([urlsplit(url).path, reason])

    page.on("request", begin_request)
    page.on("requestfinished", lambda r: pending.pop(r, None))
    page.on("requestfailed", lambda r: pending.pop(r, None))
    page.on("pageerror", lambda error: result["errors"].append(str(error)[:300]))
    page.on("requestfailed", lambda r: failed(r.url, r.failure))
    page.on("response", lambda r: failed(r.url, r.status) if r.status >= 400 else None)
    page.on("domcontentloaded", lambda: stamp("readerDom") if "/games/" in page.url else None)
    try:
        await page.add_init_script(f"({MONITOR})()")
        await page.goto(BASE + "paper-tales/?lang=" + lang, wait_until="domcontentloaded")
        await page.wait_for_selector(".tales-actions button")
        stamp("landing")
        await click(".tales-actions button")
        await click(f".templates button:nth-child({n})")
        friend = (n - 1) % 3
        title = f"Star {n} {lang}"
        await click("#atelier [name=child]")
        await page.fill("#atelier [name=child]", "Ava")
        await click(f"#atelier fieldset label:nth-of-type({friend+1})")
        await click("#atelier [name=cover]")
        await page.fill("#atelier [name=cover]", title)
        await click("#atelier .coat-set label:nth-of-type(3)")
        assert await page.inner_text("#atelier .studio-cover b") == title
        stamp("submit")
        await click("#atelier [type=submit]")
        await page.wait_for_selector("#studioOpen")
        stamp("reader")
        result["navigationMs"] = await page.evaluate(TIMINGS)
        assert urlsplit(page.url).path.endswith(f"/games/{BOOKS[n]}/"), page.url
        assert await page.input_value("#language") == lang
        assert await page.inner_text("h1") == title
        assert "Ava" in await page.inner_text("#guide")
        assert await page.is_checked('#wizard [name=coat][value="blue"]')
        assert await page.input_value("#wizard [name=pal]:checked") == ("月兔", "小熊", "小狐狸")[friend]
        assert await page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        stamp("play")
        await click("#speak")
        await page.wait_for_selector('main[data-play="playing"]')
        stamp("playing")
        await page.wait_for_function("window.voiceEvidence.samples >= 2")
        stamp("audible")
        evidence = result["voice"] = await page.evaluate("window.voiceEvidence")
        code = "zh" if lang == "zh-TW" else lang
        expected = CAST[code][8+friend]["captions"][0][1]
        assert evidence["caption"] == expected, (evidence, expected)
        await page.wait_for_function("""scene => {
            const stage = document.querySelector('.paper-stage');
            const art = [document.getElementById('plate'), ...stage.querySelectorAll('img')];
            return stage.dataset.scene === scene && art.every(i=>i.complete && i.naturalWidth);
        }""", arg=f"{n}-1")
        assert not any(url.endswith(".bin") for url, _ in result["resourcesFailed"]), "audio request failed"
        if n == 8:
            await page.screenshot(path=OUT/f"{ident}.jpg")
    except Exception as exc:
        result["errors"].append(repr(exc)[:900])
        result["pendingAtFailureMs"] = [
            [urlsplit(req.url).path, round((monotonic() - at) * 1000)]
            for req, at in pending.items()
        ]
        try:
            result["diagnosis"] = await asyncio.wait_for(page.evaluate(TIMINGS), 3)
            await page.screenshot(path=OUT/f"{ident}-failed.jpg", timeout=4000)
        except Exception:
            pass
    finally:
        stamp("end")
        (OUT/f"{ident}.json").write_text(json.dumps(result, ensure_ascii=False, indent=2))
        print(ident, result["errors"] or "PASS", result["elapsedMs"], flush=True)
        await page.context.close()
    return result


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    books = [int(os.environ["STORY_BOOK"])] if "STORY_BOOK" in os.environ else sorted(BOOKS)
    langs = [os.environ["STORY_LANG"]] if "STORY_LANG" in os.environ else LANGS
    sem = asyncio.Semaphore(int(os.getenv("TABS", "4")))
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=shutil.which("chromium"), args=[
            "--no-sandbox", "--disable-background-timer-throttling", "--disable-renderer-backgrounding"])

        async def run(*args):
            async with sem:
                return await check(browser, *args)

        rows = await asyncio.gather(*(run(n, lang, width) for n in books
                                      for lang in langs for width in (390, 1082)))
        (OUT/"report.json").write_text(json.dumps({"browser": browser.version, "base": BASE,
            "results": rows}, ensure_ascii=False, indent=2))
        await browser.close()
    failures = [r["id"] for r in rows if r["errors"]]
    print("Completed", len(rows), "failed", failures)
    if failures:
        raise SystemExit(1)


if __name__ == "__main__":
    asyncio.run(main())
