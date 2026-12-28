"""Measure UI churn over 40 stationary frames, then verify live controls."""
from playwright.sync_api import sync_playwright, expect
from urllib.parse import urljoin
import sys

with sync_playwright() as pw:
    browser = pw.chromium.launch(args=["--enable-unsafe-swiftshader"])
    page = browser.new_page(viewport={"width": 480, "height": 320})
    page.goto(urljoin(sys.argv[1],"games/living-pixels/?seed=16&mode=lite"))
    page.locator("#auto").click()
    page.locator("#shootingStar").wait_for(state="visible")
    page.keyboard.press("f")
    page.wait_for_function("document.querySelector('#hint').textContent.includes('接住了')")
    counts = page.evaluate("""async () => {
        const counts = {};
        const observer = new MutationObserver(records => {
          for (const r of records) {
            const key = r.target.id + '.' + (r.attributeName || r.type);
            counts[key] = (counts[key] || 0) + 1;
          }
        });
        for (const node of document.querySelectorAll('footer,header,#shootingStar'))
          observer.observe(node, {childList:true, subtree:true, attributes:true,
            attributeFilter:['hidden','disabled','aria-pressed','aria-label']});
        for(let i=0;i<40;i++) await new Promise(requestAnimationFrame);
        observer.disconnect();
        return counts;
    }""")
    print(counts,flush=True)
    assert sum(counts.values()) <= 4, counts
    page.locator("#build").click()
    page.wait_for_function("document.querySelector('#build').textContent==='移除樹'")
    score = page.locator("#score").text_content()
    expect(page.locator("#mapOpen")).to_have_accessible_description(score)
    page.locator("#auto").click()
    page.wait_for_function("s=>document.querySelector('#score').textContent!==s",arg=score)
    expect(page.locator("#mapOpen")).to_have_accessible_description(page.locator("#score").text_content())
    print("PASS: planting and new lamp still update the HUD")
    browser.close()
