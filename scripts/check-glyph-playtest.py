"""Exercise the offline observation sheet with synthetic inputs, never real results."""
import json
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    page = browser.new_page(viewport={"width":320,"height":568}, offline=True)
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.goto((Path(__file__).resolve().parents[1]/"docs/glyph-playtest.html").as_uri())
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    def fill(name,value):
        page.locator(f"select[name={name}]").select_option(value)
    def submit():
        page.locator("button[type=submit]").click()
    for i in range(5):
        for name,value in [("device","電腦"),("hero","是"),("lamp","是"),("light30","自主完成"),
                           ("takeover","鍵盤"),("continued","否")]:
            fill(name,value)
        if i==0:
            fill("takeover","沒有接手")
            page.once("dialog",lambda dialog:dialog.accept())
            submit()
            assert page.locator("#download").is_disabled()
            fill("takeover","鍵盤")
        if i>=3:
            fill("light30","提示後完成")
        if i==2:
            fill("star3","自主完成")
        if i in (1,3):
            fill("hook","流星")
            fill("intent","想操作")
        if i==3:
            fill("takeover","沒有接手")
            fill("light30","只觀看")
        submit()
    summary=page.locator("#summary")
    assert "需調整開場" in summary.inner_text()
    assert page.locator("button[type=submit]").is_disabled()
    page.locator("#revise").click()
    fill("light30","自主完成")
    submit()
    assert "達到開場目標" in summary.inner_text()
    assert "有流星可接 1 人" in summary.inner_text()
    assert "第一眼注意到　流星 2 人" in summary.inner_text()
    assert "表示想操作 2 人，其中實際接手 1 人" in summary.inner_text()
    assert "全體實際接手 4 人" in summary.inner_text()
    assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    with page.expect_download() as event:
        page.locator("#download").click()
    payload=json.loads(event.value.path().read_text(encoding="utf8"))
    assert len(payload["records"])==5
    assert payload["version"]==2
    assert payload["records"][0]["hook"]==""
    assert payload["records"][3]["intent"]=="想操作"
    assert payload["records"][0]["star3"]==""
    page.reload()
    assert "已記錄 0 / 5" in summary.inner_text()
    assert not errors, errors
    print("PASS offline synthetic scoring, correction, download and reset")
    browser.close()
