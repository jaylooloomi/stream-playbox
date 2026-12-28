"""Crash Chromium's GPU process and check that the drawn board really returns."""
import io
import sys

from PIL import Image
from playwright.sync_api import sync_playwright


def shares(page, box):
    """Shares of dark board pixels and of bright bead pixels."""
    image = Image.open(io.BytesIO(page.screenshot(clip=box))).convert("L")
    counts = image.histogram()
    total = sum(counts)
    return sum(counts[:100]) / total, sum(counts[190:]) / total


with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=pw.chromium.executable_path,
                                 args=["--enable-unsafe-swiftshader"])
    context = browser.new_context(viewport={"width": 1280, "height": 720})
    page = context.new_page()
    # A complete drawing keeps the picture still while it is being compared.
    page.goto(sys.argv[1].rstrip("/") + "/games/bead-pen/")
    page.wait_for_selector("#boot", state="detached")
    with page.expect_popup() as opened:
        page.click("#project")
    viewer = opened.value
    viewer.set_viewport_size({"width": 1280, "height": 720})
    page.bring_to_front()
    page.click("#draw")
    page.click("#clear")
    page.mouse.move(420, 300)
    page.mouse.down()
    page.mouse.move(860, 300, steps=8)
    page.mouse.up()
    page.wait_for_timeout(1200)
    boxes = [(page, {"x": 300, "y": 130, "width": 680, "height": 400}),
             (viewer, {"x": 300, "y": 130, "width": 680, "height": 400})]
    before = [shares(p, box) for p, box in boxes]
    assert all(dark > 0.6 and bright > 0.005 for dark, bright in before), before
    browser.new_browser_cdp_session().send("Browser.crashGpuProcess")
    page.wait_for_selector("#recovery[open]")
    page.wait_for_selector("#recovery", state="hidden", timeout=30000)
    page.wait_for_timeout(1500)
    assert not viewer.locator("body.lost").count()
    after = [shares(p, box) for p, box in boxes]
    for (old, old_bright), (new, new_bright) in zip(before, after):
        assert abs(old - new) < 0.03 and abs(old_bright - new_bright) < 0.01, (before, after)
    browser.close()
    print("Board and beads returned in both windows", before, after)
