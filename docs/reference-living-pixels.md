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

## 手機取景試玩

以下是 Chromium 在 390 × 844、流暢畫質、種子 16 的首夜實拍。兩張都在第一盞燈亮起後擷取，角色步伐與粒子的位置略有差異。

| 調整前 | 調整後 |
| --- | --- |
| ![原本的手機視野](glyph-phone-before.png) | ![拉近後的人物與接觸陰影](glyph-phone-after.png) |

人物比例增加 18%，直式遠景也拉近，這個尺寸下角色投影高度約為原本的 1.52 倍。代價是同時能看見的左右街景變少。後續真人試玩應同時記錄新玩家找到主角所需時間，以及能否在不開地圖的情況下找到下一座橋。
