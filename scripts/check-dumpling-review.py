from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, url):
    page = browser.new_page(viewport={"width": 320, "height": 568}, has_touch=True)
    page.goto(url + "dumpling-review.html")
    assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
    assert not page.is_visible("form")
    for i, query in enumerate(["?order=R100761", "?clean=1"]):
        if i == 1:
            page.tap("#questions summary")
            assert page.is_visible("form")
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth")
        with page.expect_popup() as popup:
            page.locator(f'a[href$="{query}"]').tap()
        game = popup.value
        game.wait_for_selector("#dish:not(:empty)", state="attached")
        assert game.url == url + "games/dumpling/" + query
        if i == 0:
            game.wait_for_selector("#guide:visible")
            assert "菠菜鮮蝦" in game.inner_text("#dish")
        else:
            assert game.is_hidden("footer")
        game.close()
    code = page.inner_text("#order")
    assert code != "#R100761"
    with page.expect_popup() as popup:
        page.locator('a[href="./"]').tap()
    lobby = popup.value
    card = lobby.locator('[data-game-id="dumpling"]')
    for locale, label in [
        ("en", "Enter stream code"), ("ja", "配信のコードを入力"),
        ("ko", "방송 코드 입력"), ("zh-TW", "輸入直播題號"),
    ]:
        card.wait_for()
        lobby.evaluate("s => localStorage.setItem('pawty_portal_locale', s)", locale)
        lobby.reload()
        assert card.locator(".btn-join").inner_text().strip() == label
        for width in (320, 701, 861, 1280):
            lobby.set_viewport_size({"width": width, "height": 720})
            assert card.evaluate("""async card => {
                await document.fonts.ready;
                const buttons = [...card.querySelectorAll('.card-actions > *')];
                const boxes = buttons.map(b => b.getBoundingClientRect());
                return boxes.length === 3 && buttons.every((b, i) =>
                    b.scrollWidth <= b.clientWidth && boxes[i].height >= 44 &&
                    boxes[i].left >= 0 && boxes[i].right <= innerWidth &&
                    boxes.slice(i + 1).every(r => r.left >= boxes[i].right ||
                        r.top >= boxes[i].bottom));
            }"""), (locale, width)
    lobby.set_viewport_size({"width": 320, "height": 568})
    card.locator(".btn-join").tap()
    lobby.wait_for_selector("#joinDialog[open]")
    assert lobby.url == url + "games/dumpling/?join=1"
    lobby.fill("#orderCode", code)
    lobby.tap('#joinForm button[type="submit"]')
    lobby.wait_for_selector("#guide:visible")
    assert lobby.inner_text("#ticketCode") == code
    lobby.close()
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
    assert code not in text
    page.locator('[name="跟玩結果"]').select_option(label="自行進入同一題")
    page.locator('[name="測試裝置"]').select_option(label="瀏覽器模擬")
    with page.expect_download() as download:
        page.tap("button")
    text = download.value.path().read_text(encoding="utf8")
    assert code in text and "自行進入同一題" in text and "瀏覽器模擬" in text
    assert not requests, requests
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
