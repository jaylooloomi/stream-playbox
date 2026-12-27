"""Run real auto playback through two tray changes on a production build."""
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread
from playwright.sync_api import sync_playwright


def check(browser, url):
    page = browser.new_page(viewport={"width": 800, "height": 500}, has_touch=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto(url + "?quality=low")
    page.wait_for_selector("#dish:not(:empty)")
    page.click("#speed")
    page.click("#speed")
    page.click("#hide")
    assert page.is_hidden("footer")
    styles = []
    for number in range(1, 13):
        page.wait_for_function(
            "n => document.querySelector('#dish').textContent.endsWith('　' + n + ' 顆')",
            arg=number,
        )
        label = page.text_content("#dish")
        style = label.split("・")[1].split()[0]
        assert not styles or style != styles[-1], (number, styles)
        styles.append(style)
        if number % 3 == 0:
            assert set(styles[-3:]) == {"月牙", "福袋", "手搓圓餃"}, styles
            print("Mixed trio", number // 3, "passed", flush=True)
    page.dblclick("canvas")
    page.wait_for_selector("footer:visible")
    # Some mobile engines never synthesize dblclick. Others send it
    # immediately after the second tap. Neither should toggle twice.
    page.evaluate("""() => {
      const canvas = document.querySelector('canvas');
      const tap = x => {
        for (const type of ['pointerdown','pointerup'])
          canvas.dispatchEvent(new PointerEvent(type, {
            pointerType:'touch', pointerId:2, isPrimary:true, clientX:x, clientY:200
          }));
      };
      tap(80); tap(320);
      if (document.body.classList.contains('clean')) throw Error('distant taps');
      tap(326);
      canvas.dispatchEvent(new MouseEvent('dblclick',{bubbles:true}));
      if (!document.body.classList.contains('clean')) throw Error('double toggle');
      tap(300); tap(302);
    }""")
    assert page.is_visible("footer")
    page.keyboard.down("h")
    page.keyboard.down("h")
    page.keyboard.up("h")
    assert page.is_hidden("footer")
    page.keyboard.press("h")
    page.select_option("#method", "roll")
    for number in (13, 14):
        page.wait_for_function(
            "n => document.querySelector('#dish').textContent.endsWith('手搓圓餃　' + n + ' 顆')",
            arg=number,
        )
    assert "style=roll" in page.url
    assert not errors, errors
    page.close()


if __name__ == "__main__":
    dist = Path(__file__).resolve().parents[1] / "dist"
    handler = partial(SimpleHTTPRequestHandler, directory=str(dist))
    with ThreadingHTTPServer(("127.0.0.1", 0), handler) as server, sync_playwright() as pw:
        Thread(target=server.serve_forever, daemon=True).start()
        try:
            browser = pw.chromium.launch(channel="msedge")
            check(browser, f"http://127.0.0.1:{server.server_port}/games/dumpling/")
            browser.close()
            print("Two tray changes, clean view and fixed style passed.")
        finally:
            server.shutdown()
