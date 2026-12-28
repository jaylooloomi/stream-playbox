"""Run against the built Pages site. Requires Python Playwright and Chromium."""

import os, shutil, tempfile, json, traceback, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = os.getenv("PLAYBOX_URL", "http://127.0.0.1:8348/vtuber-playbox/")
tmp = tempfile.TemporaryDirectory()


def check(n):
    def click(label):
        el = t.locator("button").filter(has_text=label).first
        if mobile:
            el.tap()
        else:
            el.press("Enter")

    def see(x):
        assert x in t.inner_text("body"), (x, t.inner_text("body"))

    def fill(id, v):
        t.fill("#" + id, v)

    def export(x):
        with t.expect_download(timeout=90000) as d:
            click(x)
        path = Path(tmp.name) / d.value.suggested_filename
        d.value.save_as(path)
        return path

    def import_bad(x):
        t.set_input_files(
            "#load",
            dict(
                name="bad.json",
                mimeType="application/json",
                buffer=json.dumps(x).encode(),
            ),
        )
        t.wait_for_function("document.querySelector('#msg').textContent.length>0")
        see("已保留")

    if n == 1:
        fill("who", "<b>星</b>")
        click("製作")
        see("<b>星</b>")
        assert not t.locator("h2 b").count()
        fill("who", "小米")
        click("製作")
        click("下一頁")
        click("下一頁")
        click("⭐")
        see("🌟")
        see("慢慢呼吸")
        click("朗讀")
        click("下一頁")
        click("停止")
        see("床邊")
        fill("who", "")
        click("製作")
        see("請填寫")
    elif n == 2:
        for x in [
            "走森林",
            "幫狐狸",
            "回起點",
            "搭船",
            "追海豚",
            "回起點",
            "走森林",
            "幫狐狸",
        ]:
            click(x)
        see("2/2")
    elif n == 3:
        click("慢慢呼吸")
        click("離開")
        see("0/3")
        assert t.locator("#stage .prop").last.evaluate("e=>!e.style.animation")
        click("上學緊張")
        click("慢慢呼吸")
        t.wait_for_function("document.body.innerText.includes('3/3')", timeout=16000)
        see("陪我")
        click("生氣")
        click("略過")
        see("放鬆")
        click("離開")
    elif n == 4:
        pic = t.locator("h1").screenshot(type="jpeg")
        for caption in ["山", "海"]:
            t.set_input_files(
                "#pic", dict(name="a.jpg", mimeType="image/jpeg", buffer=pic)
            )
            fill("caption", caption)
            click("加入")
            t.locator("h3", has_text=caption).wait_for()
        click("移到第一頁")
        see("海")
        click("下一頁")
        click("刪除")
        t.wait_for_function("document.querySelector('h3').textContent==='海'")
        t.set_input_files(
            "#pic", dict(name="a.jpg", mimeType="image/jpeg", buffer=b"x" * 5242881)
        )
        click("加入")
        see("5 MB")
    elif n == 5:
        click("開卡")
        for i in [0, 0]:
            t.locator("#stage button").nth(i).press("Enter")
        see("1/3")
        assert t.get_by_text("拆禮物").is_disabled()
        for i in [1, 2]:
            t.locator("#stage button").nth(i).press("Enter")
        click("拆禮物")
        see("生日快樂")
        click("重播")
        see("0/3")
    elif n in [6, 7]:
        for x in (
            ["地球", "太陽", "有液態", "紅色"]
            if n == 6
            else ["聽音", "🍎", "🐄", "🦆", "🐄"]
        ):
            t.locator("article button").filter(has_text=x).last.press("Enter")
            if x in ("地球", "🐄") and "3/3" not in t.inner_text("body"):
                see("0/3" if n == 6 else "1/3")
                see("再試")
        see("3/3")
    elif n == 8:
        assert t.get_by_text("上一幕").is_disabled()
        click("1891")
        see("臺北")
        click("1893")
        click("首末比較")
        see("新竹")
    elif n == 9:
        for x in ["日本", "法國", "巴黎鐵塔", "台灣", "埃及", "日本"]:
            click(x)
        see("4/4")
    elif n == 10:
        for i in [1, 1, 1, 2, 2, 3]:
            click("第" + str(i) + "盤")
        assert t.get_by_text("第1盤").is_disabled()
        click("檢查")
        see("尚未平均")
        click("取回")
        click("第3盤")
        click("檢查")
        see("6 ÷ 3 = 2")
    elif n == 11:
        click("測試")
        t.wait_for_function("document.querySelector('#time').textContent==='00:05'")
        click("暫停")
        t.wait_for_timeout(3000)
        see("00:05")
        click("繼續")
        t.wait_for_function("document.body.innerText.includes('長大')", timeout=13000)
        click("測試")
        click("取消")
        see("1 棵")
    elif n == 12:
        for x in ["A1", "樹", "B2", "移動", "B2", "C2", "撤銷"]:
            click(x)
        f = export("下載")
        click("清空")
        t.set_input_files("#load", f)
        t.locator("button", has_text="B2 🌳").wait_for()
        import_bad(dict(version=1, grid={"Z9": "🌳"}))
        t.locator("button", has_text="A1").locator('img[alt="小屋"]').wait_for()
        assert t.locator('#stage img[src$="house0.webp"]').count() == 1
    elif n == 13:
        for x in ["📚", "🪶", "🪔", "提示"]:
            click(x)
        see("窗邊")
        click("🪟")
        click("開寶箱")
        see("通關")
    elif n == 14:
        click("餵食")
        click("玩球")
        click("藍色")
        see("60")
        see("65")
        for _ in range(2):
            click("餵食")
        see("100")
        assert t.get_by_text("餵食").is_disabled()
    elif n == 15:
        click("開聲音")
        click("開始")
        click("雪山")
        see("木屋")
        t.evaluate("Date.now=()=>new Date().getTime()+61000")
        t.wait_for_function("document.body.innerText.includes('休息')")
    elif n == 16:
        click("製作")
        click("下一頁")
        click("下一頁")
        fill("guest", "小林")
        click("預覽")
        see("尚未送出")
        assert "小林" in export("下載").read_text()
        fill("seats", "0")
        click("下載")
        see("限 1")
        t.select_option("#rsvp", "婉拒")
        assert t.input_value("#seats") == "0" and t.is_disabled("#seats")
        assert "0 席" in export("下載").read_text()
        assert "小林" not in t.evaluate("JSON.stringify(localStorage)")
    elif n == 17:
        t.locator("button", has_text="移至").nth(1).press("Enter")
        t.locator("button", has_text="加入").last.press("Enter")
        see("重複")
        assert t.pdf().startswith(b"%PDF")
    elif n == 18:
        click("烘焙")
        click("沖煮")
        click("查看")
        see("350")
        click("關閉")
        assert t.evaluate("document.activeElement.textContent") == "查看商品"
        click("種植")
        see("1/4")
    elif n == 19:
        click("製作")
        t.locator("#seek").evaluate(
            "e=>{e.value=4;e.dispatchEvent(new Event('input'))}"
        )
        see("4.0 / 9 秒 · 飛翔")
        out = export("匯出影片")
        assert out.stat().st_size > 10000
        t.wait_for_function("document.querySelector('video')?.videoWidth===720")
        assert t.eval_on_selector("video", "v=>v.videoHeight") == 1280
        t.eval_on_selector("video", "v=>v.play()")
        t.wait_for_function("document.querySelector('video').currentTime > 0.2")
        if shutil.which("ffprobe"):
            import subprocess

            times = subprocess.check_output(
                [
                    "ffprobe",
                    "-v",
                    "error",
                    "-select_streams",
                    "v",
                    "-show_entries",
                    "packet=pts_time",
                    "-of",
                    "csv=p=0",
                    str(out),
                ]
            ).splitlines()
            print("Video", times[-1])
            if t.evaluate("!!window.VideoEncoder"):
                assert len(times) == 108
                assert abs(float(times[-1].split(b",")[0]) - 107 / 12) < 0.01
            assert 8 < float(times[-1].split(b",")[0]) < 10
    elif n == 20:
        click("建立")
        click("下一頁")
        fill("text", "找到星星")
        click("移到")
        see("找到星星")
        f = export("下載")
        t.set_input_files("#load", f)
        t.wait_for_timeout(150)
        import_bad({"version": 1})
        see("找到星星")


errors = []
with sync_playwright() as w:
    b = w.chromium.launch(
        executable_path=shutil.which("chromium"), args=["--no-sandbox"]
    )
    for mobile in [True, False]:
        t = b.new_page(
            viewport={"width": 375 if mobile else 1280, "height": 812},
            has_touch=mobile,
            reduced_motion="reduce" if mobile else "no-preference",
        )
        t.set_default_timeout(20000)
        t.on("dialog", lambda d: d.accept())
        t.on("pageerror", lambda e: errors.append(str(e)))
        t.route("https://fonts.*/**", lambda r: r.abort())
        t.goto(base, wait_until="domcontentloaded", timeout=30000)
        t.wait_for_selector(
            'li[data-game-id^="paper-"]', state="attached", timeout=30000
        )
        assert not t.locator('#portal-games-grid [data-game-id^="paper-"]').count()
        t.click(".paper-banner")
        filters = t.locator(".paper-groups button")
        for group in range(1, 5):
            filters.nth(group).click()
            assert t.locator("#paper li:visible").count() == 5
        filters.first.click()
        assert t.locator("#paper li:visible").count() == 20
        assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
        links = t.locator('li[data-game-id^="paper-"] a').evaluate_all(
            "els=>[...new Set(els.map(x=>x.href))]"
        )
        assert len(links) == 20, links
        for n, url in enumerate(links, 1):
            if sys.argv[1:] and str(n) not in sys.argv[1:]:
                continue
            try:
                t.goto(url + "?play=1")
                t.wait_for_selector("article button")
                t.context.set_offline(True)
                assert int(t.get_attribute("body", "data-id")) == n
                t.wait_for_function(
                    "document.querySelectorAll('#stage img').length >= 4 && [...document.querySelectorAll('#stage img')].every(im=>im.naturalWidth>0)"
                )
                check(n)
                t.wait_for_function(
                    "[...document.querySelectorAll('#stage img')].every(im=>im.naturalWidth>0)"
                )
                if t.locator("#stage button.prop").count():
                    t.locator("#stage").scroll_into_view_if_needed()
                    assert t.locator("#stage button.prop").evaluate_all("""buttons=>buttons.every(button=>{
                        const b=button.getBoundingClientRect();
                        return b.width>=30 && b.height>=30 && button.contains(document.elementFromPoint(b.x+b.width/2,b.y+b.height/2))
                    })""")
                assert t.evaluate("document.documentElement.scrollWidth<=innerWidth")
                key = "papercraft." + url.split("paper-")[-1].split("/")[0] + ".v1"
                assert t.evaluate("k=>localStorage.getItem(k)", key) not in (None, "{}")
                before = t.inner_text("h2")
                store = t.evaluate("JSON.stringify(localStorage)")
                t.context.set_offline(False)
                t.reload()
                t.wait_for_selector("article button")
                assert store == t.evaluate("JSON.stringify(localStorage)")
                assert before == t.inner_text("h2")
                if n == 4:
                    t.wait_for_selector(".photo")
                t.click("#clear")
                assert (
                    t.evaluate(
                        "localStorage.getItem('papercraft.'+location.pathname.split('paper-')[1].split('/')[0]+'.v1')"
                    )
                    == "{}"
                )
                print("PASS", mobile, n, flush=True)
            except Exception:
                t.context.set_offline(False)
                errors.append(url)
                traceback.print_exc()
        t.close()
    b.close()
assert not errors, errors
