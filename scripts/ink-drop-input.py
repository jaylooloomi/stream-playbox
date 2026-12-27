"""Exercise real keyboard focus and two concurrent touch pointers in local Chromium."""

import runpy
from pathlib import Path
from playwright.sync_api import sync_playwright

qa = runpy.run_path(str(Path(__file__).with_name("ink-drop-stream.py")))
with sync_playwright() as p:
    b = p.chromium.launch(args=["--enable-unsafe-swiftshader"])
    a = b.new_page(has_touch=True, viewport={"width": 390, "height": 844})
    a.route("**/*", qa["local_asset"])
    errors = []
    a.on("pageerror", lambda e: errors.append(str(e)))
    a.goto(qa["BASE"] + "games/ink-drop/", wait_until="networkidle")
    a.locator("#try").click()
    a.keyboard.press("ArrowUp")

    def positions():
        return a.locator(".puzzle-grid i.solid").evaluate_all(
            "els=>els.map(c=>Array.from(c.parentElement.children).indexOf(c))"
        )

    before = positions()
    a.locator("#hint").focus()
    a.keyboard.press("Enter")
    assert a.locator(".hint").count() == 3 and positions() == before
    a.keyboard.press("ArrowRight")
    a.keyboard.press("ArrowRight")
    a.keyboard.press("Space")
    assert a.locator("#next-move").is_visible()
    a.locator("#back").click()
    footer = a.locator("footer button")
    footer.nth(1).focus()
    a.keyboard.press("Enter")
    a.keyboard.press("ArrowLeft")
    a.keyboard.press("Space")
    a.wait_for_function("document.querySelector('.stats b').textContent==='00005'", timeout=2500)
    footer.nth(3).focus()
    a.keyboard.press("Space")
    assert a.locator("body.paused").count() == 1
    a.keyboard.press("Enter")
    assert not a.locator("body.paused").count()
    # A phone hides the mode buttons during play and returns them on pause.
    a.wait_for_function("document.body.classList.contains('busy')", timeout=2500)
    assert not footer.nth(2).is_visible() and footer.nth(3).is_visible()
    footer.nth(3).tap()
    footer.nth(2).tap()
    cdp = a.context.new_cdp_session(a)

    def points(dy, dx):
        return [
            dict(
                x=int(r["x"] + r["width"] / 2) + dx * (1 - 2 * i),
                y=int(r["y"] + r["height"] / 2) + dy,
                id=i + 1,
            )
            for i, r in enumerate(wells)
        ]

    def touch(kind, pts):
        cdp.send(
            "Input.dispatchTouchEvent", {"type": "touch" + kind, "touchPoints": pts}
        )

    wells = [w.bounding_box() for w in a.locator(".well").all()]
    touch("Start", points(0, 0))
    touch("Move", points(0, 35))
    touch("End", [])
    a.wait_for_function("document.querySelector('#opening').hidden", timeout=2000)
    touch("Start", points(0, 0))
    touch("Move", points(65, 0))
    touch("Cancel", [])
    assert a.locator(".stats b").all_text_contents() == ["00000", "00000"]
    touch("Start", points(0, 0))
    touch("Move", points(65, 0))
    touch("End", [])
    a.wait_for_function(
        "Array.from(document.querySelectorAll('.stats b')).every(b=>b.textContent==='00005')",
        timeout=2000,
    )
    # Both human seats have independent uses. The same key cannot spend twice.
    footer.nth(2).tap()
    swaps = a.locator(".swap")
    swaps.first.tap()
    a.wait_for_function("document.querySelector('.swap').hidden", timeout=2500)
    assert swaps.last.is_visible()
    a.keyboard.press("q")
    a.keyboard.press("/")
    a.wait_for_function(
        "Array.from(document.querySelectorAll('.swap')).every(b=>b.hidden)",
        timeout=2500,
    )
    footer.nth(1).tap()
    swaps.first.wait_for(state="visible")
    assert not swaps.last.is_visible()
    a.keyboard.press("q")
    swaps.first.wait_for(state="hidden")
    a.add_init_script("Math.random=()=>37/4294967296")
    a.reload(wait_until="networkidle")
    a.locator("#learn").tap()
    guide = a.locator("#place-guide")
    assert a.locator("#rules").is_visible()
    # The guide looks one piece ahead, so the exact turn may improve.
    for _ in range(12):
        if guide.is_disabled():
            break
        guide.tap(timeout=2500)
        a.wait_for_timeout(130)
    assert guide.is_disabled()
    assert int(a.locator(".record b").first.text_content()) == 1
    align = a.locator("#align-guide")
    assert align.is_visible()
    score = a.locator(".stats b").first
    before = score.text_content()
    await_alignment = "document.querySelector('#lesson-tip').textContent.includes('已對準')"
    align.tap()
    a.wait_for_function(await_alignment, timeout=2500)
    a.keyboard.press("f")
    assert score.text_content() == before
    a.keyboard.press("Space")
    a.wait_for_function("s=>document.querySelector('.stats b').textContent!==s", arg=before, timeout=2500)
    a.keyboard.press("g")
    assert not align.is_visible() and not a.locator("#landing i").count()
    a.keyboard.press("p")
    a.locator("#options button").nth(1).tap()
    assert not guide.is_visible() and not align.is_visible()
    a.wait_for_function("document.querySelectorAll('#landing i').length>0",timeout=2500)
    # Follow the visible guide for ten turns. It then expires on a low stack.
    keys = {"left": "a", "spin": "w", "right": "d"}
    for _ in range(10):
        for _ in range(9):
            step = a.locator("nav .suggested").get_attribute("data-action")
            if step == "drop":
                break
            a.keyboard.press(keys[step])
            a.wait_for_timeout(40)
        before = score.text_content()
        a.keyboard.press("Space")
        a.wait_for_function("s=>document.querySelector('.stats b').textContent!==s",arg=before,timeout=2500)
    assert not a.locator("#landing i,nav .suggested").count()
    assert "正常落速" in a.locator("#personal").text_content()
    # A tall stack brings it back, with the reason written next to it.
    for _ in range(12):
        if "疊高了" in a.locator("#personal").text_content():
            break
        a.keyboard.press("Space")
        a.wait_for_timeout(120)
    a.wait_for_function("document.querySelector('#personal').textContent.includes('疊高了')", timeout=2500)
    assert a.locator("#landing i").count()
    assert not errors, errors
    print(
        "Keyboard focus, preserved hint, two concurrent swipes, cancel and dual hard drops passed."
    )
