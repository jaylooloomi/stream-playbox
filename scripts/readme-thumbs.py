"""產生 README 遊戲表格用的縮圖：docs/readme/games/<id>.webp，一律 720x405（16:9）。

原圖 public/portal/* 給大廳與分享卡使用，這裡只讀取、不修改。

    python scripts/readme-thumbs.py              # 由原圖重做（tsmc.svg 需要 Playwright + Chrome）
    python scripts/readme-thumbs.py --live [id]  # 重拍 LIVE 清單的線上實機畫面

需要 Pillow；新增遊戲時在 CROPS 或 LIVE 加一行，然後看過成品再提交。
"""
import io
import sys
from pathlib import Path

from PIL import Image, ImageOps

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'public/portal'
OUT = ROOT / 'docs/readme/games'
SIZE = (720, 405)
SITE = 'https://jaylooloomi.github.io/vtuber-playbox/games/'

# id: (原圖, 裁切左, 上, 寬[, 補邊方式])。高度固定為寬的 9/16；框可超出原圖，
# 'mirror' 以鏡射補邊，'smear' 把邊緣像素往外延伸（只適合素色背景）。
CROPS = {
    'fruit-slice': ('thumb-fruit.jpg', 0, 0, 1120),
    'bubble-rush': ('thumb-bubble.jpg', 0, 0, 1120),
    'spin-arena': ('thumb-spin.jpg', 0, 0, 1120),
    'mrt-dash': ('thumb-mrt.jpg', 8, 0, 1120),
    'pawty-crasher': ('thumb-pawty.jpg', 22, -10, 1156, 'mirror'),
    'serpent-apex': ('thumb-serpent.jpg', 28, -10, 1156, 'mirror'),
    'snack-sneak': ('thumb-snack.jpg', 0, 0, 1120),
    'cat-bank': ('thumb-catbank.jpg', 20, 0, 1120),
    'ring-sort': ('thumb-ring.jpg', 28, 0, 1120),
    'peach-studio': ('thumb-peach.jpg', -8, 90, 846, 'mirror'),
    'luge': ('luge.jpg', 0, 0, 960),
    'living-pixels': ('glyph.jpg', 0, 10, 960),
    'bead-pen': ('thumb-bead.jpg', -83, 0, 1066, 'smear'),
    'stair-drop': ('thumb-stair-drop.jpg', 40, 0, 1120),
    'asmr': ('thumb-asmr.jpg', 4, 0, 533),
    'sugar-sand': ('thumb-sugar.jpg', -181, 50, 1075, 'smear'),
    'dumpling': ('dumpling.jpg', 0, 0, 1152),
    'wild-magic': ('thumb-wild.jpg', 0, 0, 960),
    'marble-loop': ('thumb-marble.jpg', 70, 0, 1120),
    'duskwood': ('thumb-duskwood.jpg', -55, 14, 1390, 'mirror'),
    'slice-parade': ('thumb-slice.jpg', 0, 0, 960),
}

# id: (網址, 等待秒數, 裁切左, 上, 寬, 是否隱藏畫布以外的介面)，座標以 1280x720 視窗計。
LIVE = {
    'crush': ('crush/', 7, 440, 150, 840, True),
    'ink-drop': ('ink-drop/', 19, 160, 32, 960, False),
    'stair-loop': ('stair-loop/', 9, 80, 45, 1200, True),
    'grain-asmr': ('grain-asmr/', 19, 0, 0, 1280, True),
    '1a2b': ('1a2b/', 19, 108, 86, 1064, False),
}
HIDE_UI = 'body *{visibility:hidden!important}canvas{visibility:visible!important}'


def save(image: Image.Image, game: str) -> None:
    OUT.mkdir(parents=True, exist_ok=True)
    image = image.convert('RGB').resize(SIZE, Image.Resampling.LANCZOS)
    image.save(OUT / f'{game}.webp', quality=84, method=6)
    print(game, (OUT / f'{game}.webp').stat().st_size // 1024, 'KB')


def crop(name: str, x: int, y: int, w: int, fill: str = '') -> Image.Image:
    image = Image.open(SRC / name).convert('RGB')
    h = round(w * 9 / 16)
    if name == 'thumb-sugar.jpg':  # 去掉盤子外框與圓角，才能往兩側延伸盤面
        image = image.crop((26, 0, 694, image.height))
        x -= 26
    pad = max(0, -x), max(0, -y), max(0, x + w - image.width), max(0, y + h - image.height)
    if any(pad):
        assert fill, f'{name}: 裁切框超出原圖'
        left, top, right, bottom = pad
        big = Image.new('RGB', (image.width + left + right, image.height + top + bottom))
        big.paste(image, (left, top))
        for size, at, flip in ((left, 0, 0), (right, left + image.width, image.width - right)):
            if size:
                strip = image.crop((flip, 0, flip + size, image.height))
                if fill == 'mirror':
                    strip = ImageOps.mirror(strip)
                else:
                    edge = 0 if at == 0 else image.width - 4
                    strip = image.crop((edge, 0, edge + 4, image.height)).resize((size, image.height))
                big.paste(strip, (at, top))
        for size, at, flip in ((top, 0, top), (bottom, top + image.height, top + image.height - bottom)):
            if size:
                big.paste(ImageOps.flip(big.crop((0, flip, big.width, flip + size))), (0, at))
        image, x, y = big, x + left, y + top
    return image.crop((x, y, x + w, y + h))


def tsmc(browser) -> Image.Image:
    # 4:3 的 SVG：貓與耳機不動，只把底色和走勢線往兩側畫寬成 16:9。
    svg = (SRC / 'tsmc.svg').read_text(encoding='utf8')
    for old, new in (
        ('viewBox="0 0 320 240"', 'viewBox="-53 0 427 240" width="1440" height="810"'),
        ('<rect width="320" height="240"', '<rect x="-60" width="440" height="240"'),
        ('M-20 190L80 84 190 150 340 16', 'M-120 296L80 84 190 150 400 -38'),
    ):
        assert old in svg, old
        svg = svg.replace(old, new)
    page = browser.new_page(viewport={'width': 1440, 'height': 810})
    page.set_content(f'<body style="margin:0">{svg}')
    shot = page.screenshot()
    page.close()
    return Image.open(io.BytesIO(shot))


def live(browser, url: str, wait: int, x: int, y: int, w: int, hide: bool) -> Image.Image:
    page = browser.new_page(viewport={'width': 1280, 'height': 720}, device_scale_factor=1.5)
    page.goto(SITE + url, wait_until='load')
    page.wait_for_timeout(wait * 1000)
    if hide:
        page.add_style_tag(content=HIDE_UI)
    clip = {'x': x, 'y': y, 'width': w, 'height': w * 9 / 16}
    shot = page.screenshot(clip=clip)
    page.close()
    return Image.open(io.BytesIO(shot))


def main() -> None:
    from playwright.sync_api import sync_playwright

    args = sys.argv[1:]
    with sync_playwright() as p:
        browser = p.chromium.launch(channel='chrome', args=['--use-angle=d3d11', '--mute-audio'])
        if args[:1] == ['--live']:
            for game in args[1:] or LIVE:
                save(live(browser, *LIVE[game]), game)
        else:
            for game, spec in CROPS.items():
                save(crop(*spec), game)
            save(tsmc(browser), 'tsmc-live')
        browser.close()


if __name__ == '__main__':
    main()
