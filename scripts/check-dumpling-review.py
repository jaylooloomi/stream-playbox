from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, url):
    page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    page.goto(url + "dumpling-review.html")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    for i, query in enumerate(["?order=R100761", "?clean=1"]):
        with page.expect_popup() as popup:
            page.locator("a").nth(i).tap()
        game = popup.value
        game.wait_for_selector("#dish:not(:empty)", state="attached")
        assert game.url == url + "games/dumpling/" + query
        if i == 0:
            game.wait_for_selector("#guide:visible")
            assert "菠菜鮮蝦" in game.inner_text("#dish")
        else:
            assert game.is_hidden("footer")
        game.close()
    requests = []
    page.on("request", lambda request: requests.append(request.url))
    page.tap("button")
    assert "至少" in page.inner_text("[role=status]")
    page.locator("select").first.select_option(index=1)
    page.locator("textarea").first.fill("測試文字 <一次> & 換行\n第二行")
    with page.expect_download() as download:
        page.tap("button")
    text = download.value.path().read_text(encoding="utf8")
    assert "測試文字 <一次> & 換行\n第二行" in text and "觸控" in text
    assert "上線建議" not in text and not requests, requests
    print("Mobile links, empty form, offline UTF-8 feedback export passed.")


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="msedge")
            check(browser, f"http://127.0.0.1:{server.server_port}/")
            browser.close()
        finally:
            server.shutdown()
