# 日日餃子

在專案根目錄執行 `npm ci`、`npm run dev`，從終端機列出的本機網址開啟下列路徑。若部署在 GitHub Pages，路徑前要保留 `/vtuber-playbox`。

| 想做什麼 | 路徑 |
| --- | --- |
| 隨機展演或玩一盤 | `/games/dumpling/` |
| 挑戰[預覽影片](../../docs/dumpling-preview.mp4)的四顆餃子 | `/games/dumpling/?order=R100761` |
| 直接開啟直播題號輸入或最近完成清單 | `/games/dumpling/?join=1` |
| 直播淨畫面 | `/games/dumpling/?clean=1` |
| 固定只搓圓餃 | `/games/dumpling/?clean=1&style=roll` |
| 主持試玩與下載觀察紀錄 | `/dumpling-review.html` |

## 第一盤

直線進入凸起的內框時按空白鍵，每顆三步，四顆共十二步。也可以直接在料理台操作。

1. 點一下放餡。
2. 左右滑動捏褶，直線進框時放開。
3. 月牙和福袋按住封口，圓餃來回滑動。直線進框時放開。

每步得 20、70 或 100 分。主廚指定的那顆三步都至少 70 分，就能端出花漾拼盤。任何一顆三步都滿分，立即取得該口味和包法的金印。六種餡配三種包法，共 18 枚。金印、個人最佳和音量設定只保存在目前瀏覽器的網站資料。

結算時點選餃子看哪一步失分。選「同題再挑戰」比較進步幅度，選「換一題」會吃到前一盤缺少的兩種餡。集章冊可以指定第一顆。出餐後用分享按鈕複製帶分數的同題網址，觀眾能逐步比對分差。這是友誼挑戰，連結中的成績可編輯，無法作為正式排名依據。

## 直播

自動展演每輪依序抽完六種餡。混合包法每三顆各有一顆月牙、福袋和手搓圓餃。以 `style=crescent`、`style=pouch` 或 `style=roll` 固定包法。低效能設備可加 `quality=low`。按 H 或雙擊料理台切換控制列。

初次進入保持靜音。點「音樂」後可切換五首配樂和單曲循環或輪播，配樂、廚房環境聲和操作音分開調整。要保留廚房聲，可只把配樂調到零。分頁進入背景時會暫停，直播前請在實際擷取環境確認畫面與聲音。

## 評審與重現

請先從試玩頁自行操作，再記錄第一個卡關點和出餐後主動選擇的動作。表單下載到本機，不會自動提交。另請記錄所測分支版本與裝置類型，方便重現。

在根目錄執行 `npm test` 和 `npm run build`。以下瀏覽器測試另需 Python、Playwright 及 Microsoft Edge，使用預設根路徑的 `dist/`。

| 指令 | 主要檢查 |
| --- | --- |
| `python scripts/check-dumpling.py` | 大廳同題、操作、分享、WebGL 恢復與影片備援 |
| `python scripts/check-dumpling-input.py` | 鍵盤與模擬觸控各玩 12 步，核對白線位置、判定分數及瀏覽器事件延遲 |
| `python scripts/check-dumpling-chef.py` | 主廚獎勵、金印、重玩及大廳成績 |
| `python scripts/check-dumpling-stream.py` | 連續換盤、淨畫面和固定包法 |
| `python scripts/check-dumpling-soak.py` | 建置後用 Edge 實時播放 30 分鐘，每分鐘記錄進度、幀時間和記憶體。加 `--minutes 1` 可快速檢查 |
| `python scripts/check-dumpling-audio.py --rotation` | 音檔載入、完整輪播和中斷恢復 |
| `python scripts/check-dumpling-review.py` | 試玩入口與本機回饋下載 |

[原始影片與取材](../../docs/dumpling-reference.md) · [實測、選曲與玩法投票](../../docs/dumpling-playtest.md)

## 直播觀眾跟玩

在大廳的「日日餃子」卡片按「輸入直播題號」，或在自動展演按「輸入題號」。輸入主播畫面上的六位數，題號若以 R 開頭也要輸入，例如 R100761。按「挑戰同題」就能玩相同四顆餃子。要跟主播逐步比分，請開啟對方結算後分享的連結。題號本身不包含分數。

## 回到玩過的題目

同一分頁透過 sessionStorage 記住最近 12 個不同題號各自最後完成的一盤。換題後回來，或重新載入後再開相同題號，都可以逐步對照上次成績。中途離開不會覆蓋紀錄。若瀏覽器停用分頁儲存，仍可在重新載入前比較。分享目標優先顯示，個人成績不會被對方的目標覆蓋。

完成一盤後，展演的「輸入題號」會改成「題號／重玩」。清單依完成時間由新到舊排列，列出題號、第一顆的口味與包法，以及上次總分。點選一列就能重玩該題。

## 單檔離線試玩

在 [PR #14](https://github.com/jaylooloomi/vtuber-playbox/pull/14) 的功能分支上，CI 通過後可登入 GitHub，開啟該次 Actions 執行摘要，在 Artifacts 下載 `dumpling-offline`，解壓縮後用 Edge 開啟 `dumpling.html`。每次建置保留 14 天。測試時請記下對應的提交短碼。可用 `python scripts/check-dumpling-offline.py "解壓縮後的路徑/dumpling.html"` 對照同一版的預覽檔並驗證斷網試玩。

在根目錄安裝相依套件後執行 `npm run build:dumpling-offline`，輸出 `offline.local/dumpling.html`。用桌面 Edge 直接開啟這個檔案即可展演或挑戰，不需要伺服器。內含 Three.js 授權文字、五首配樂、環境音及 24 秒預覽。若無法使用 WebGL，可下載內嵌影片。

離線版只複製題號，避免分享本機路徑。要比較朋友的分數請使用網頁版。檔案移動後，瀏覽器可能無法沿用原本的集章紀錄。

主持試玩時請把 `review.html` 與 `dumpling.html` 解壓縮到同一資料夾，先開啟 `review.html`。第一盤與跟玩任務會分別開啟遊戲，問卷只在本機匯出。CI 版紀錄附上提交短碼。離線跟玩從料理台開始，不能用來判斷大廳入口是否好找。建置後可用 `python scripts/check-dumpling-offline.py` 在無網路的 Edge 環境檢查遊戲與問卷。
