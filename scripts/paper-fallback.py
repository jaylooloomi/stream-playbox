"""Exercise denied storage, missing Web APIs and PNG fallback on the built site."""

import os, shutil
from playwright.sync_api import sync_playwright

base = os.getenv("PLAYBOX_URL", "http://127.0.0.1:8348/vtuber-playbox/")
with sync_playwright() as w:
    b = w.chromium.launch(executable_path=shutil.which("chromium"))
    page = b.new_page()
    page.set_default_timeout(8000)
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.add_init_script("""Storage.prototype.setItem=()=>{throw new Error('blocked')};
    window.AudioContext=undefined; window.MediaRecorder=undefined;
    Object.defineProperty(window,'speechSynthesis',{value:undefined});""")
    for slug, action, expected in [
        ("bedtime", "朗讀", "無可用本機語音"),
        ("ambient", "開聲音", "無聲模式"),
        ("video", "匯出影片", "無法錄製"),
        ("adventure", "走森林", "求救聲"),
    ]:
        page.goto(base + "games/paper-" + slug + "/")
        page.get_by_role("button", name=action).click()
        page.get_by_text(expected, exact=False).first.wait_for()
        if slug == "adventure":
            page.get_by_text("本次變更未保存").wait_for()
            page.get_by_role("button", name="幫狐狸").click()
            assert "樹屋" in page.inner_text("body")
        if slug == "video":
            downloads = []
            page.on("download", lambda d: downloads.append(d))
            page.get_by_role("button", name="下載三張 PNG").click()
            for _ in range(60):
                if len(downloads) == 3:
                    break
                page.wait_for_timeout(100)
            assert len(downloads) == 3
            for d in downloads:
                assert d.path().read_bytes().startswith(b"\x89PNG")
        print("PASS fallback", slug)
    b.close()
    assert not errors, errors
