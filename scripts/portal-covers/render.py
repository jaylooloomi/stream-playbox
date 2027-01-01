"""大廳封面的英、日、韓版。底圖（同資料夾 *.jpg）已去掉中文標題，這裡疊上各語言文字。
執行：python scripts/portal-covers/render.py   → public/portal/l10n/<名稱>-<語言>.jpg
ink-drop 與 1a2b 是遊戲實機畫面：加 --live 會用線上版重新截圖。"""
import base64, pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).parent
OUT = HERE.parents[1] / 'public/portal/l10n'
LIVE = 'https://jaylooloomi.github.io/vtuber-playbox/games/'
FONT = {
    'en': "'Fredoka','Zen Maru Gothic'",
    'ja': "'Zen Maru Gothic','Yu Gothic'",
    'ko': "'Jua','Malgun Gothic'",
}
# (class, 左, 上, 寬, 高, 轉幾度, 最大字級, {語言: 文字})；文字會自動縮到框內
COVERS = {
    'bubble': [
        ('grape', 24, 424, 640, 126, 0, 96, dict(en='Pop Rush', ja='ぷちぷちラッシュ', ko='뽁뽁 러시')),
        ('dark', 30, 558, 600, 50, 0, 26, dict(en='Hit the bubble that lights up. New room every time.', ja='光った泡を押そう。遊ぶたびに部屋が変わる。', ko='불이 켜진 버블을 눌러요. 매번 방이 바뀌어요.')),
    ],
    'mrt': [
        ('night', 290, 20, 620, 150, 0, 104, dict(en='MRT Rush', ja='ギリギリ乗車ダッシュ', ko='지하철 막차 돌진')),
        ('blue', 34, 26, 236, 76, -4, 30, dict(en='BL · Bannan rush', ja='BL 板南線ラッシュ', ko='BL 반난선 러시')),
        ('goldpill', 376, 536, 448, 74, 0, 30, dict(en='Shoved past the line? You miss it!', ja='黄色い線の外に出たら乗れない！', ko='노란 선 밖으로 밀리면 못 타요!')),
    ],
    'pawty': [
        ('brown', 24, 20, 490, 128, -2, 76, dict(en='Not looking? Push!', ja='見てない今だ！', ko='안 볼 때 밀어!')),
        ('brownpill', 34, 146, 466, 92, -2, 34, dict(en='Paw-ty Crasher · Act innocent', ja='ニャン破壊王・落として知らん顔', ko='냥이 파괴왕 · 밀고 시치미 떼기')),
        ('dark', 940, 540, 230, 74, 0, 28, dict(en='60-second crime', ja='60秒の完全犯罪', ko='60초 완전 범죄')),
    ],
    'serpent': [
        ('red', 40, 88, 556, 146, -4, 82, dict(en='Two-Player 3D Snake', ja='ふたりで3Dスネーク', ko='2인 3D 스네이크')),
        ('glass', 1000, 22, 176, 334, 0, 30, dict(en='90 seconds.<br>Top score<br>wins.<br><i>Crash and<br>you’re their<br>lunch.</i>', ja='90秒の<br>スコア対決。<br><i>ぶつかると<br>エサになる。</i>', ko='90초<br>점수 대결.<br><i>부딪히면<br>상대의 먹이!</i>')),
    ],
    'snack': [
        ('chalk', 40, 60, 330, 300, 0, 78, dict(en='Snack<br><i>Sneak</i>', ja='授業中<br><i>こっそり<br>おやつ</i>', ko='수업시간<br><i>몰래<br>과자먹기</i>')),
        ('chalksub', 40, 372, 330, 60, 0, 28, dict(en='Crunch too loud and it’s over.', ja='大きな音を立てたらアウト。', ko='크게 씹으면 들켜요.')),
    ],
    'stair-drop': [
        ('night', 200, 22, 800, 160, 0, 100, dict(en='<i>Wait Up,</i> Trash Truck!', ja='<i>待って！</i>ゴミ収集車', ko='<i>쓰레기차야</i> 기다려!')),
    ],
}
CSS = """
@import url('https://fonts.googleapis.com/css2?family=Fredoka:wght@700&family=Jua&family=Zen+Maru+Gothic:wght@900&display=block');
*{box-sizing:border-box}body{margin:0;width:1200px;height:630px;position:relative;overflow:hidden}
img{position:absolute;inset:0;width:1200px;height:630px}
div{position:absolute;display:flex;align-items:center;justify-content:center;text-align:center;font-weight:900;line-height:1.14;color:#fff;border-radius:22px;padding:6px 24px}
span{white-space:nowrap}html[lang=ko] div{font-weight:400}.glass{padding:6px}i{font-style:normal;color:#ffd84a}
.grape{background:#4c2391;border:5px solid #fff}
.night{background:#241d52;border:5px solid #fff}
.brown{background:#40261a;border:5px solid #fff3dc}
.dark{background:#241c1a;border-radius:14px}
.blue{background:#1767b5;border:4px solid #fff;border-radius:14px}
.goldpill{background:#211d47;color:#ffe15e;border:3px solid #ffe15e;border-radius:40px}
.brownpill{background:#5b3524;border:4px solid #fff3dc;border-radius:50px}
.red{background:#e8432c;border:5px solid #fff4dc;border-radius:0}
.glass{background:#070d18;border:2px solid #4b5563;border-radius:0}
.chalk{justify-content:flex-start;text-align:left;text-shadow:0 4px 14px #000}
.chalksub{justify-content:flex-start;text-align:left;text-shadow:0 2px 8px #000}
"""
FIT = """async()=>{await document.fonts.ready;for(const d of document.querySelectorAll('div')){const s=d.firstElementChild;let n=+d.dataset.max;
const w=d.clientWidth-(d.className==='glass'?20:44),h=d.clientHeight-8;do{s.style.fontSize=n+'px'}while((s.offsetWidth>w||s.offsetHeight>h)&&--n>12)}}"""

def overlays(browser):
    page = browser.new_page(viewport={'width': 1200, 'height': 630})
    for name, boxes in COVERS.items():
        base = base64.b64encode((HERE / f'{name}.jpg').read_bytes()).decode()
        for lang in FONT:
            html = ''.join(
                f'<div class="{c}" data-max="{m}" style="left:{x}px;top:{y}px;width:{w}px;height:{h}px;transform:rotate({r}deg)"><span>{t[lang]}</span></div>'
                for c, x, y, w, h, r, m, t in boxes)
            page.set_content(f'<html lang="{lang}"><style>{CSS}body{{font-family:{FONT[lang]},sans-serif}}</style><img src="data:image/jpeg;base64,{base}">{html}')
            page.wait_for_load_state('networkidle')
            page.evaluate(FIT)
            page.screenshot(path=str(OUT / f'{name}-{lang}.jpg'), type='jpeg', quality=86)

def live(browser):
    for name, url, size, wait, (x, y, w, h) in (('ink-drop', 'ink-drop/?lang=', (960, 810), 22, (100, 45, 740, 605)), ('1a2b', '1a2b/?lang=', (1280, 800), 9, (82, 124, 541, 425))):
        for lang in FONT:
            page = browser.new_page(viewport={'width': size[0], 'height': size[1]})
            page.goto(LIVE + url + lang)
            page.wait_for_timeout(wait * 1000)
            page.screenshot(path=str(OUT / f'{name}-{lang}.jpg'), type='jpeg', quality=86,
                            clip={'x': x, 'y': y, 'width': w, 'height': h})
            page.close()

if __name__ == '__main__':
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        b = p.chromium.launch(args=['--use-angle=d3d11', '--ignore-gpu-blocklist'])
        (live if '--live' in sys.argv else overlays)(b)
        b.close()
