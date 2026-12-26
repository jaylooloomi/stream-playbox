"""Smoke-test a VITE_BASE_PATH=/vtuber-playbox/ build with local files only."""
from pathlib import Path
from urllib.parse import urlparse, unquote

from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[1] / "dist"
PREFIX = "/vtuber-playbox/"
BASE = "https://pages.test" + PREFIX


def main():
    errors = []
    audio = set()

    def serve(route):
        url = urlparse(route.request.url)
        if url.hostname != "pages.test":
            route.abort()
            return
        path = unquote(url.path)
        if not path.startswith(PREFIX):
            errors.append(path)
            route.abort()
            return
        asset = (ROOT / path[len(PREFIX):]).resolve()
        if asset.is_dir():
            asset /= "index.html"
        if not asset.is_relative_to(ROOT) or not asset.is_file():
            errors.append(path)
            route.abort()
            return
        if asset.suffix == ".mp3":
            audio.add(path)
        route.fulfill(path=asset)

    with sync_playwright() as pw:
        browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
        page = browser.new_page(viewport={"width": 390, "height": 844}, locale="zh-TW")
        page.route("**/*", serve)
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.set_default_timeout(12000)
        page.goto(BASE)
        for _ in range(4):
            page.click("[data-howto=stair-loop]")
            assert "約戰" in page.inner_text("#howto-backdrop")
            for width, height in [(320,568),(568,320)]:
                page.set_viewport_size({"width":width,"height":height})
                card = page.locator(".howto-card").bounding_box()
                assert card and card["y"] >= 0 and card["y"] + card["height"] <= height, card
                for selector in [".howto-actions .btn-play",".howto-close"]:
                    page.locator(selector).scroll_into_view_if_needed()
                    assert page.locator(selector).evaluate("""el=>{
                        const r=el.getBoundingClientRect();
                        return r.top>=0 && r.bottom<=innerHeight;
                    }""")
            page.click(".howto-close")
            page.click("#portal-lang-btn")
        page.set_viewport_size({"width":390,"height":844})
        page.click("[data-howto=stair-loop]")
        assert "約戰" in page.inner_text("#howto-backdrop")
        page.click("#howto-backdrop .btn-play")
        page.wait_for_selector("body > canvas")
        assert page.url == BASE + "games/stair-loop/"
        page.click("#music")
        for song in range(5):
            page.select_option("#song", str(song))
            page.wait_for_function("""id => performance.getEntriesByType('resource')
                .some(r => r.name.includes('/assets/'+id+'-') && r.name.endsWith('.mp3')
                    && r.decodedBodySize>0)""", arg=song)
        assert len(audio) == 6, audio
        page.goto(BASE+"games/stair-loop/?track=spiral#bell=eeeeeeeeee")
        for _ in range(2):
            page.wait_for_selector("#handoff")
            assert "950" in page.inner_text("#targetScore")
            page.reload()
        page.click("#playSecond")
        assert "950" in page.inner_text("#duel")
        assert not errors, errors
        browser.close()
        print("Portal, six audio assets, challenge invite and reload passed")


if __name__ == "__main__":
    main()
