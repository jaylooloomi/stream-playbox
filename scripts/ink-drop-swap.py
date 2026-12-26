"""Verify a human swap through a real clear, replay, shared move and retry.

Build for the Pages base path first. All requests resolve to local files.
"""

from pathlib import Path
import runpy
from playwright.sync_api import sync_playwright

qa = runpy.run_path(str(Path(__file__).with_name("ink-drop-stream.py")))

with sync_playwright() as p:
    browser = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
    errors = []

    def open_page(url):
        page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
        page.route("**/*", qa["local_asset"])
        page.on("pageerror", lambda e: errors.append(str(e)))
        page.add_init_script("""
            const queue = [];
            let time = 100000;
            window.requestAnimationFrame = fn => queue.push(fn);
            window.step = (ms=40) => {
              time += ms;
              queue.splice(0).forEach(fn => fn(time));
            };
            Math.random = () => 0.314159;
            Object.defineProperty(navigator,'clipboard',{value:undefined});
        """)
        page.goto(url, wait_until="networkidle")
        page.evaluate("step()")
        return page

    game = open_page(qa["BASE"] + "games/ink-drop/")
    game.locator("footer button").nth(2).tap()
    game.evaluate("step()")

    def place(dx, rotate=False):
        if rotate:
            game.keyboard.press("w")
        for _ in range(abs(dx)):
            game.keyboard.press("a" if dx < 0 else "d")
        game.keyboard.press("Space")
        game.evaluate("step()")

    def setup():
        for dx in [-3, -3, -2, 2]:
            place(dx)
        place(1, True)
        assert game.locator(".stats b").all_text_contents() == ["00025", "00000"]

    setup()
    game.locator(".swap").first.tap()
    game.evaluate("step()")
    place(3)
    assert game.locator(".stats b").all_text_contents() == ["00130", "00000"]
    # The other player stacks straight up, leaving the swap as the winning move.
    for _ in range(17):
        if game.locator("#result").text_content():
            break
        game.keyboard.press("Enter")
        game.evaluate("step()")
    assert game.locator("#wins").text_content() == "1 : 0"
    game.keyboard.press("r")
    game.evaluate("step(500)")
    assert game.locator("#replay").is_visible()
    assert not game.locator(".swap:visible").count()
    game.evaluate("for(let n=0;n<6;n++)step(1000)")
    assert game.locator("#wins").text_content() == "1 : 0"
    game.locator("#try").tap()
    game.locator("#copy").tap()
    link = game.locator("#link").input_value()
    assert "#move=1." in link
    viewer = open_page(link)
    assert viewer.locator("#objective").text_content() == "一塊消 1 行"
    for _ in range(3):
        viewer.keyboard.press("ArrowRight")
    viewer.keyboard.press("Space")
    assert viewer.locator("output").text_content().startswith("成功")
    game.locator("#back").tap()
    # A fresh random seed would change the deck. Retry must use the old seed.
    game.evaluate("Math.random = () => 0.791234")
    game.keyboard.press("t")
    game.evaluate("step()")
    assert game.locator(".swap:visible").count() == 2
    setup()
    place(3)
    assert game.locator(".stats b").all_text_contents() == ["00030", "00000"]
    assert not errors, errors
    print("Same-deck scores 130 and 30. Replay, shared cross clear and reset passed.")
    browser.close()
