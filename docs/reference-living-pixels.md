# 《字海夜航》原始參考影片

[觀看原始 YouTube Shorts](https://www.youtube.com/shorts/LGUuEhCvXrE) · [一般播放頁](https://www.youtube.com/watch?v=LGUuEhCvXrE)

| 項目 | 影片資訊 |
| --- | --- |
| 原始標題 | WHAT IF EVERY PIXEL WAS A CHARACTER?! 🤯💀 #Shorts #developer #gaming #pixelgaming #tech #pixel #game |
| 發布頻道 | [Python Expert](https://www.youtube.com/@Python_expert) |
| 發布日期 | 2026-12-06 |
| 片長 | 17 秒 |
| 影片 ID | `LGUuEhCvXrE` |

標題與頻道取自 [YouTube oEmbed](https://www.youtube.com/oembed?url=https%3A%2F%2Fwww.youtube.com%2Fwatch%3Fv%3DLGUuEhCvXrE&format=json)，日期與片長取自上方播放頁的影片資料。頻道欄記錄影片發布者，未確認示範作品的開發者。

## 設計參考

影片說明以 ASCII 字元藝術為主題，讓大量文字符號組成遊戲畫面。對《字海夜航》來說，值得保留的觀看體驗是遠看能辨認街景與人物，近看才發現光影由字元拼成。

[《字海夜航》](../games/living-pixels/README.md) 使用 Three.js 建立河港場景，再將畫面轉為字元。開放探索、隨機巡遊、點燈換夜與尋貓都是本專案延伸的玩法。可對照[遊戲實際畫面](../games/living-pixels/catch.jpg)檢查字元效果和互動提示的辨識度。

### 原片鏡頭紀錄

| 時間 | 畫面觀察 |
| --- | --- |
| [開場](https://www.youtube.com/watch?v=LGUuEhCvXrE&t=0s) | 拱形建築、門邊燈光和圍欄勾出街景，人物只占一小部分。 |
| [約 2–10 秒](https://www.youtube.com/watch?v=LGUuEhCvXrE&t=2s) | 角色走動時，近景讓人看清衣服和地面上的標點符號。 |
| [約 12–16 秒](https://www.youtube.com/watch?v=LGUuEhCvXrE&t=12s) | 回到遠景，能再次看出人物與建築的比例。 |

### 《字海夜航》近景對照

下圖是本專案在 Chromium 模擬 390 × 844 的遊戲截圖。以 `?seed=16&mode=lite` 進入，停下自動巡遊，切到第二夜後按「放大字元」。新版鏡頭對準角色軀幹，讓觀眾能從帽帶、腰帶和衣襬辨認出字元拼成的紋理。按「回到遠景」即可繼續找路。開啟「減少動態」會立即切換鏡頭。

| 原近景 | 新近景 |
| --- | --- |
| ![原近景中的提燈旅人](glyph-close-before.png) | ![新版近景中的帽帶、圍巾與提燈](glyph-close-after.png) |

### 第六盞燈亮起時

從近景進入五秒慶典，鏡頭會暫時拉遠，結束後回到近景。演出期間若手動調整，換夜後會沿用新的選擇。減少動態模式直接切換取景。以下是種子 16、390 × 844、燈楓結局的 Chromium 模擬截圖。

| 原本沿用角色近景 | 新版慶典取景 |
| --- | --- |
| ![近景天燈擋住旅人](glyph-live-close.png) | ![拉遠後天燈沿河岸升起](glyph-live-wide.png) |

`scripts/check-glyph-live-camera.py` 連續巡遊兩夜，量測攝影機視野與字元大小，分別驗證自動恢復和玩家手動切換。

## 手機取景試玩

以下是 Chromium 在 390 × 844、流暢畫質、種子 16 的首夜實拍。兩張都在第一盞燈亮起後擷取，角色步伐與粒子的位置略有差異。

| 調整前 | 調整後 |
| --- | --- |
| ![原本的手機視野](glyph-phone-before.png) | ![拉近後的人物與接觸陰影](glyph-phone-after.png) |

人物比例增加 18%，直式遠景也拉近，這個尺寸下角色投影高度約為原本的 1.52 倍。代價是同時能看見的左右街景變少。後續真人試玩應同時記錄新玩家找到主角所需時間，以及能否在不開地圖的情況下找到下一座橋。

## 六燈齊明後的五秒

以下是同一座河港在第六盞燈亮起約 2.5 秒後的畫面。種子固定為 16，僅替換分享地圖的樹種。測試以加速方式走完巡遊並隱藏介面，觀察三種結局在沒有文字提示時的差別。

| 螢柳・流螢之舞 | 鷺松・白鷺歸巢 | 燈楓・天燈祭 |
| --- | --- | --- |
| ![兩道流螢盤旋](glyph-finale-0.png) | ![白鷺向鏡頭飛來](glyph-finale-1.png) | ![天燈分批升空](glyph-finale-2.png) |

以 scripts/check-glyph-finale.py 傳入 Vite 根網址及 --shots 可重拍。減少動態模式使用精簡的固定隊形。尚未透過真人盲測確認辨識率。

### 從遊戲入口選夜景

在入口頁按《字海夜航》的「玩法」，可點選三張實拍圖之一開始巡遊。預設樹種決定六燈全亮後的演出，玩家仍可途中改種。「隨機出發」保留原來的隨機地圖。入口選擇的繁中、英文、日文或韓文會套用到巡遊、接流星、種樹和玩法設定。地圖、夜景冊、尋貓、居民對話、布置與音樂面板也沿用相同語言。

[手機玩法視窗](glyph-guide.png) · [入口流程測試](../scripts/check-glyph-portal.py)

## 四種天氣

| 楓火・陣風捲葉 | 霜雪・雪花緩降 |
| --- | --- |
| ![楓火](glyph-season-0.png) | ![霜雪](glyph-season-1.png) |
| 花雨・花瓣橫飄 | 流螢・河岸微光 |
| ![花雨](glyph-season-2.png) | ![流螢](glyph-season-3.png) |

以種子 16 至 19 固定鏡位，使用流暢畫質拍攝。scripts/check-glyph-weather.py 在測試分頁中只推進天氣時間，檢查第 1 秒與第 3 秒不同，回到第 1 秒畫面相同。加上 --shots 可重拍。減少動態模式會隱藏粒子並固定水波，四季仍保留各自的河面色彩。

### 四語巡遊

| 繁中 | English | 日本語 | 한국어 |
| --- | --- | --- | --- |
| ![繁中](glyph-tour-zh-Hant.png) | ![English](glyph-tour-en.png) | ![日本語](glyph-tour-ja.png) | ![한국어](glyph-tour-ko.png) |

scripts/check-glyph-locale.py 從入口依序切換四種語言，檢查 320 × 568 觸控版面、選擇天燈祭、接流星、設定、換夜及種樹。使用同一瀏覽器的入口語言偏好，分享連結不會改變接收者的語言。

[英文布置畫面](glyph-decor-en.png)取自 320 × 568 的 Chromium 觸控模擬。scripts/check-glyph-quests-en.py 驗證英文線索、送貓回家、依願望放置物件、拜訪居民和地圖標籤。四語介面已做功能測試，尚未由各語言母語玩家審校。

最新一輪的直播畫面改版與前後對照見[第八輪試玩紀錄](glyph-playtest-round8.md)。
