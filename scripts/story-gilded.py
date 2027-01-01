"""Exercise the localized reader, Studio, More, page turns and live playback.

From the repository root, serve the app and set PLAYBOX_URL to its base URL.
STORY_OUTPUT sets the evidence directory. STORY_BOOK restricts a smoke test to
one volume. This is a UI and playback-start check, not the full offline suite.
"""
import asyncio
import json
import os
from pathlib import Path
import re
import shutil

from playwright.async_api import async_playwright


BASE = os.getenv("PLAYBOX_URL", "http://localhost:8756/").rstrip("/") + "/"
OUT = Path(os.getenv("STORY_OUTPUT", "/tmp/gilded-test"))
LANGS = ("zh-TW", "en", "ja", "ko")
BOOKS = {
    int(re.search(r'data-id="(\d+)"', page.read_text())[1]): page.parent.name
    for page in Path("games").glob("paper-*/index.html")
}
assert sorted(BOOKS) == list(range(1, 21))

# Sample actual rendered positions, including text widths, rather than trusting
# the stylesheet. Store the boxes to make language-induced shifts diagnosable.
LAYOUT = """ids => {
  const rects = {};
  for (const id of ids) {
    const el = document.querySelector(id), b = el.getBoundingClientRect();
    const [x,y,w,h] = [b.left,b.top,b.width,b.height].map(Math.round);
    rects[id] = {x,y,w,h,overflow:el.scrollWidth-el.clientWidth};
    if (x < -1 || x+w > innerWidth+1 || !h || !w)
      throw Error('Invisible or clipped '+id+' '+JSON.stringify(rects[id]));
  }
  if(document.documentElement.scrollWidth > innerWidth+1)
    throw Error('Document overflow');
  return rects;
}"""

# The narrator uses Web Audio's time-domain samples for the mouth ellipse.
# Require a non-silent signal, a matching caption, scene assets and distinct poses.
PROBE = """([scene,cues]) => {
  const id = key=>document.getElementById(key);
  const stage = document.querySelector('.paper-stage');
  const log = window.probe ||= {frames:0,signal:0,poses:0};
  if(id('host').hidden || !id('line').hidden || !id('subtitle').textContent) return false;
  if(!cues.includes(id('subtitle').textContent)) throw Error('Wrong caption: '+id('subtitle').textContent);
  log.caption = id('subtitle').textContent;
  log.scene = stage.dataset.scene;
  log.frames++;
  log.signal = Math.max(log.signal, +id('mouth').getAttribute('ry'));
  const pose = Array.from(stage.querySelectorAll('[data-actor]'),
    el => el.style.transform+el.style.left+el.style.bottom).join('');
  if(pose && pose!==log.prev) {log.poses++;log.prev=pose}
  const art = [id('plate'),...stage.querySelectorAll('img')];
  if(log.scene === scene && log.signal>1.01 && log.poses>=3 &&
     art.every(im=>im.complete && im.naturalWidth)) {
    const {prev,...result}=log;
    return result;
  }
  return false;
}"""


async def check(p, width, n, lang):
    mobile = width < 800
    ident = f"{width}-{n:02d}-{lang}"
    record = {"id": ident, "errors": []}
    def on_error(e):
        record["errors"].append(str(e))
    p.on("pageerror", on_error)
    click = p.tap if mobile else p.click

    async def check_focus(selector):
        # Use keyboard modality so :focus-visible is tested even on buttons.
        await p.keyboard.press("Tab")
        control = p.locator(selector)
        await control.focus()
        result = await control.evaluate("""e => {
          const s = getComputedStyle(e);
          const label = e.closest('label');
          return [e.matches(':focus-visible'), s.outlineWidth, s.outlineOffset,
                  !!label && getComputedStyle(label).outlineStyle !== 'none'];
        }""")
        assert result == [True, "2px", "-2px", False], (selector, result)

    async def snap(label):
        await p.screenshot(path=OUT/f"{ident}-{label}.jpg", quality=80)

    try:
        await p.goto(BASE + "games/" + BOOKS[n] + "/", wait_until="domcontentloaded")
        await p.wait_for_selector("#studioOpen")
        # Switch even when the requested language is the initial default.
        routes = [lang] if await p.input_value("#language") != lang else ["ja" if lang!="ja" else "en", lang]
        for target in routes:
            await click("#quickLanguageToggle")
            await click(f'#quickLanguageMenu button[value="{target}"]')
            await p.wait_for_selector("#moreSheet", state="hidden")
            assert await p.input_value("#language") == target, "language not applied"

        await check_focus("#quickLanguageToggle")
        await click("#sleepTimer")
        await check_focus('#sleepDialog [data-minutes="10"]')
        await click(".sleep-close")
        await click("#moreOpen")
        await p.wait_for_selector("#moreSheet[open]")
        record["more"] = await p.evaluate(LAYOUT, ["#moreSheet", "#moreSheet .sheetClose", "#languageToggle"])
        if n == 1:
            await snap("more")
        for tab in ("queue", "offline", "journal", "family", "read"):
            await click("#tab-" + tab)
            assert await p.locator("#panel-" + tab).is_visible()
            assert await p.locator('#moreSheet [role="tabpanel"]:visible').count() == 1
            assert await p.locator("#moreSheet").evaluate("e => e.scrollWidth <= e.clientWidth")
        await click("#moreSheet .sheetClose")
        await click("#studioOpen")
        await p.wait_for_selector("#studioSheet[open] #tailor[open] #wizard")
        for selector in ("#ageToggle", *[f'#wizard input[name="{field}"]'
                                         for field in ("child", "feeling", "cover", "note")]):
            await check_focus(selector)
        create = await p.locator('#wizard [type=submit]').bounding_box()
        forget = await p.locator('#forget').bounding_box()
        assert all(abs(create[key]-forget[key]) < 1 for key in ("x","width"))
        await p.fill('#wizard [name="child"]', "小葵")
        record["studio"] = await p.evaluate(LAYOUT, ["#studioSheet", "#studioSheet .sheetClose", "#wizard"])
        if n == 1:
            await p.evaluate("document.activeElement.blur()")
            await snap("studio")
        await click("#studioSheet .sheetClose")
        await p.wait_for_selector("#studioSheet", state="hidden")
        assert await p.inner_text("#folio") == "1 / 20"
        await p.evaluate("window.scrollTo(0,0)")
        await p.wait_for_function("document.getElementById('plate').naturalWidth>0")
        record["title"] = await p.title()
        boxes = record["reader"] = await p.evaluate(LAYOUT, [
            ".reader-head h1", "#studioOpen", "#spread", "#speak", "#folio", "#line",
            "#next", "#prev", "#favoriteStory", "#sleepTimer", "#moreOpen"])
        await snap("reader")
        assert boxes["#studioOpen"]["x"] > width/2
        assert boxes["#studioOpen"]["y"] < 125
        assert all(boxes[x]["overflow"] <= 2 for x in ("#studioOpen","#line","#moreOpen"))
        assert await p.locator("#offlineBook").is_hidden()
        await click("#next")
        await p.wait_for_selector(f'.paper-stage[data-scene="{n}-2"]', state="attached")
        assert await p.inner_text("#folio") == "2 / 20"
        await click("#prev")
        await p.wait_for_selector(f'.paper-stage[data-scene="{n}-1"]', state="attached")
        assert await p.inner_text("#folio") == "1 / 20"
        code = "zh" if lang == "zh-TW" else lang
        root = Path("src/paper")
        clips = json.loads((root/f"night/{n}.json").read_text())[code][0]
        end = json.loads((root/f"spreads/{n}.json").read_text())[0][4][code][0]
        cues = [line for clip in clips for _, line in clip["captions"]][:end]
        await click("#speak")
        proof = await p.wait_for_function(PROBE, arg=[f"{n}-1", cues], timeout=35000)
        record["playback"] = await proof.json_value()
        playing = record["playing"] = await p.evaluate(LAYOUT, [
            ".reader-head nav a", "#halt", "#speak", "#quickLanguageToggle", "#studioOpen", "#subtitle"])
        if n == 1:
            await snap("playing")
        nav = list(playing.values())[:5]
        assert all(a["x"]+a["w"] <= b["x"]+1 for a,b in zip(nav,nav[1:])), "overlapping controls"
        await click("#speak")
        assert await p.get_attribute("main", "data-play") == "paused"
        await click("#speak")
        assert await p.get_attribute("main", "data-play") == "playing"
        await click("#halt")
        assert not await p.get_attribute("main", "data-play")
        await click("#studioOpen")
        assert await p.input_value('[name="child"]') == "小葵", "draft lost"
        await p.fill('[name="cover"]', "小葵 ☆")
        await click("#wizard fieldset label:nth-of-type(2)")
        await click(".coat-set label:nth-of-type(2)")
        await click('#wizard button[type="submit"]')
        await p.wait_for_selector("#studioSheet", state="hidden")
        assert await p.title() == "小葵 ☆"
        assert await p.get_attribute("main", "data-coat") == "berry"
        assert await p.locator('.stand[data-actor="bear"]').count() > 0
        record["custom"] = True
        await click("#studioOpen")
        await p.wait_for_selector("#myStories article")
        await click("#original")
        await p.wait_for_selector("#studioSheet", state="hidden")
        assert await p.title() == record["title"]
        record["restored"] = True
    except Exception as exc:
        record["errors"].append(repr(exc)[:520])
        if not p.is_closed():
            print(ident, await p.evaluate("window.probe"), flush=True)
            await snap("error")
    finally:
        p.remove_listener("pageerror",on_error)
        (OUT/f"{ident}.json").write_text(json.dumps(record, ensure_ascii=False, indent=2))
        print(ident, record["errors"] or "PASS", flush=True)
    return record


async def main():
    OUT.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as pw:
        browser = await pw.chromium.launch(executable_path=None if os.getenv("BUNDLED_BROWSER") else shutil.which("chromium"),
            args=["--no-sandbox","--disable-background-timer-throttling","--disable-renderer-backgrounding"])
        sem = asyncio.Semaphore(int(os.getenv("TABS","4")))

        books = [int(os.environ["STORY_BOOK"])] if os.getenv("STORY_BOOK") else sorted(BOOKS)

        async def series(width, index):
            async with sem:
                mobile = width < 800
                ctx = await browser.new_context(
                    viewport={"width": width, "height": 844 if mobile else 900},
                    is_mobile=mobile, has_touch=mobile, locale="zh-TW")
                p = await ctx.new_page()
                p.set_default_timeout(30000)
                try:
                    return [await check(p, width, n, LANGS[(index + n-1) % 4]) for n in books]
                finally:
                    await ctx.close()

        groups = await asyncio.gather(*(series(w,i) for i in range(4) for w in (390,1280)))
        rows = [row for group in groups for row in group]
        await browser.close()
    failed = [r["id"] for r in rows if r["errors"]]
    print("Completed",len(rows),"failed",failed)
    assert not failed


if __name__ == "__main__":
    asyncio.run(main())
