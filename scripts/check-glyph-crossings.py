"""Play eight consecutive rescues from the clues, including all home markers."""
from playwright.sync_api import sync_playwright
from urllib.parse import urljoin
import sys

stops = {"西北岸":"潮音塔", "東北岸":"朱鳥居", "西南岸":"竹月園", "東南岸":"風車埠"}
with sync_playwright() as pw:
    browser = pw.chromium.launch(channel="chromium", args=["--enable-gpu"])
    page = browser.new_page(viewport={"width": 390, "height": 844}, has_touch=True)
    page.set_default_timeout(60000)
    page.goto(urljoin(sys.argv[1], "games/living-pixels/?seed=16&mode=lite"))
    routes = set()
    homes = set()
    previous = None
    for night in range(1, 9):
        page.locator("#quest").tap()
        clue = page.locator("#clue")
        clue.filter(has_text="找小橘").wait_for()
        text = clue.inner_text()
        assert set(page.locator("#chart .cat-visited").all_inner_texts()) == homes
        pickup = next(stop for direction, stop in stops.items() if direction in text)
        page.locator("#chart").get_by_text(pickup, exact=True).tap()
        page.locator("#quest").filter(has_text="帶貓回家").wait_for()
        page.locator("#quest").tap()
        target = page.locator("#chart .cat-home")
        home = target.inner_text()
        assert ("新家" in text) == (bool(homes) and home not in homes)
        assert (pickup, home) not in routes
        assert home != previous
        previous = home
        target.tap()
        page.locator("#quest").filter(has_text="已送達").wait_for()
        routes.add((pickup, home))
        homes.add(home)
        print(night, pickup, home, page.locator("#quest").inner_text(), flush=True)
        if night < 8:
            page.locator("#options").tap()
            page.locator("#next").tap()
    assert "4/4" in page.locator("#quest").inner_text()
    page.reload()
    page.locator("#quest").tap()
    assert set(page.locator("#chart .cat-visited").all_inner_texts()) == homes
    browser.close()
