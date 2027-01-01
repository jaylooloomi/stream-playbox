# 紙雕童話館

[開啟童話館](https://jaylooloomi.github.io/vtuber-playbox/#paper) 可選晚安、遠行、自然與奇遇。20 本原作長篇各 20 頁，共 400 頁，短篇共 81 頁。兩種版本都支援觸控翻頁、重讀與本機保存。點插畫中央的三角形從目前頁自動播放紙雕動畫和所選語系的旁白，直到最後一頁。每頁旁白結束後紙片會收起，書頁沿中央書脊翻轉，下一幕角色再依序從書上立起。可暫停、繼續或重播，手動翻頁會取消連播。系統設定減少動態效果時保留自動翻頁與旁白。每本第一次使用時會下載並解碼全書語音，之後同頁工作階段內可重播。清除本書紀錄不會刪除舊互動版的資料。

書架的金色書籤顯示長篇頁碼。切換短篇並留在同一章時，回到長篇可接續原本的閱讀位置。若已換章，則從該章第一頁開始。清除本書紀錄也會清除書籤。

## 續讀與語音中斷

- 每本書保留原作和最近一份自訂版。重新製作時取代自訂版。書架顯示最後使用的版本，清除本書紀錄會移除兩版。姓名和心情留在本機，共用裝置使用完畢可清除。
- 切語保留已展開的本頁全文，翻頁和開始播放時收起。暫停時停用旁白動畫幀和字幕計時器，繼續時沿用音訊時鐘。
- 音訊請求最多等待 10 秒。語音失敗時沿用字幕與動畫，自動翻頁不反覆抓取失敗的音訊包。瀏覽器發出 online 事件後在背景重試，下一段可用的旁白接續播放。沒有回報連線變化時可停止再按播放。
- 設定 PLAYBOX_URL 為建置站根網址，執行 `python scripts/story-recovery.py`。使用 Chromium 觸控模擬，攔截第一次音訊請求、模擬重新連線、檢查音量反應與字幕、暫停及續播。STORY_OUTPUT 可指定驗收目錄。
- 執行 `python scripts/story-editions.py` 檢查 20 本四語的雙版本存檔與全文切換。指定 STORY_MOBILE=1 可用手機視窗重跑。兩種驗收請分別指定 STORY_OUTPUT 以保留結果。

每本的固定語音位於 public/paper/voice。JSON 按頁記錄各句在同編號 bin 內的起點、長度、字幕、語氣、秒數和人聲起點。音訊包按順序串接獨立 MP3，播放前要依 offset 和 size 切開。使用 edge-tts 7.4.3 配音，發音人見下表。播放時無須向微軟送出台詞。

以 PLAYBOX_URL 指定正式建置的根網址，含最後斜線。用 Python Playwright 和 Chromium 執行 scripts/story-check.py 驗證四語系相對座標與每頁內容，執行 scripts/story-voice-check.py 檢查全書解碼、字幕、嘴型、翻頁停止和錯誤回退。

## 四語閱讀器與版面驗收

首頁與閱讀器共用 pawty_portal_locale，預設繁體中文。閱讀器上方可切換繁中、英文、日文或韓文，切換時保留本書頁碼、已選夥伴及未送出的表單，朗讀中會從當頁開頭改用新語系。訂做時，家長輸入的文字照原樣保留。互動版（?play）同樣支援四語，文字在 src/paper/lang.js。兩種模式都先看網址的 ?lang=，再看 pawty_portal_locale、pawty_locale。

- 中文原稿在 src/paper/books.ts。其他三語書名與首頁摘要在 src/portal/paperCopy.ts，故事和逐頁導讀分別在 src/paper/tales.txt 和 prompts.txt。空行分書，換行分頁，直線依序分隔英日韓，波浪號分隔與動畫對應的句子。新增書頁時請一併檢查四語順序及動作數。
- 四語原作皆預先配音。點播放後只下載當前語系的整本錄音，解碼後從目前頁開始。換語系時停止舊音源、清除待顯示的字幕、取消舊下載，再從同頁第一句開始。音訊下載失敗時保留該語言的文字並自動翻頁。
- 訂做故事會優先使用裝置上的對應語音，兒童姓名與心情不送往合成服務。缺少本機語音時會顯示專屬導讀並播放該語系的原作錄音。裝置合成的台詞無法取得音量取樣，不支援原作錄音的逐幀嘴型。
- 導覽、頁碼、角色、表單與翻頁按鈕預留固定範圍。菱形頁碼以 CSS 繪製，消除各字型的字寬差。極長的自訂內容可在文字區捲動。
- 用 PLAYBOX_URL 指向建置站根目錄，執行 python scripts/story-languages.py。它檢查每頁譯文和旁白句數、普通與訂做兩個狀態，並用 320、375、1280 像素寬度逐頁量測各元件相對於日文版的座標和尺寸。執行 python scripts/story-language-playback.py 可模擬本機語音選擇、切換中斷、缺語音、暫停續播與自訂姓名。這些測試不評估實機的聲音品質。

## 配音驗收

|語系|發音人|相對於 public/paper/voice 的位置|
|---|---|---|
|繁中|zh-CN-XiaoyiNeural|根目錄|
|英文|en-US-JennyNeural|en/|
|日文|ja-JP-NanamiNeural|ja/|
|韓文|ko-KR-SunHiNeural|ko/|

四語共 80 本次、324 頁次、624 句。各句沿用中文原作的語氣標記。每句由原始錄音保留約 70 毫秒前導，再壓成 96 kbps 單聲道 MP3，重新量測峰值 5% 的起點。播放時以音訊輸出時間顯示字幕及驅動分句動作，另由 AnalyserNode 的 RMS 控制嘴型。

1. 執行 `python scripts/audit-story-dubs.py > audit.csv`。需 NumPy 及支援 MP3 的 libsndfile。可把保留的 voice-raw 路徑當第一個參數來比對字頭。
2. 將 PLAYBOX_URL 設為建置站根目錄，包含結尾的斜線。依序執行 `python scripts/story-dubs.py zh-TW`，再以 en、ja、ko 重複。可在語系後指定書號。每本報告存入 REPORT 路徑，預設 /tmp/dub-report。以 Chromium 375 × 812 觸控模式，停用合成語音，量測實際解碼樣本與字幕 DOM 更新時間差，檢查文字、嘴型幅度、紙偶變化、翻頁次數及橫向溢出。時間差上限 120 毫秒。這是瀏覽器輸出時間量測，不含實體揚聲器或外接藍牙延遲。
3. 執行 `python scripts/story-language-playback.py` 驗證切換、暫停、重播、訂做與斷線備援。

## 逐頁動作與訂做我的童話

每本書的每一頁在 src/paper/directions.js 有獨立的動作安排。時間以句子編號加句內進度表示，從零起算。正式旁白使用音訊播放時間，本機語音以每句開始和結尾事件配合字數估算。系統開啟減少動態效果時略過動作。

訂做後，名字、年齡、心情和夥伴會留在這本書的本機紀錄中。每頁有專屬導讀。第一本可直接替換月兔，其餘故事保留原主角，夥伴陪孩子參與。選「讀原來的故事」可還原。若裝置沒有相符的本機語音，會播放所選語系的原版配音，家長可照著導讀陪念。網站不會上傳表單內容。

scripts/story-playback.py 檢查每頁的紙偶位移、圖片解碼、字幕順序、翻頁次數和播放控制。預設第一本原速，其他書縮短音訊和等待時間。設定 FULL=1 可全程原速。scripts/story-custom.py 測試自訂、重新整理、還原、原版錄音備援和模擬裝置語音的台詞。

## 原版互動體驗

下表是各書保留下來的原始內容，可從閱讀頁底部進入。

| 編號 | 遊戲 | 試玩路線 |
| --- | --- | --- |
| 01 | [個人化睡前繪本](https://jaylooloomi.github.io/vtuber-playbox/games/paper-bedtime/?play=1) | 輸入小米、5 歲、怕黑，選月兔 → 翻到第 3 頁點星星 → 點朗讀後翻頁，再按停止 |
| 02 | [互動冒險故事](https://jaylooloomi.github.io/vtuber-playbox/games/paper-adventure/?play=1) | 打開森林入口 → 走森林，選幫狐狸 → 回起點搭船，選追海豚 |
| 03 | [兒童情緒繪本](https://jaylooloomi.github.io/vtuber-playbox/games/paper-feelings/?play=1) | 選上學緊張 → 選慢慢呼吸，完成三輪開花與合花 → 改選生氣，略過練習 |
| 04 | [家庭立體紀念冊](https://jaylooloomi.github.io/vtuber-playbox/games/paper-family/?play=1) | 新增旅行相簿，放入兩張 JPEG 並分別題名山、海 → 把海移到第一頁再預覽 → 刪除山並確認 |
| 05 | [生日立體祝福卡](https://jaylooloomi.github.io/vtuber-playbox/games/paper-birthday/?play=1) | 填阿禾、生日快樂，選三根蠟燭 → 點三根不同蠟燭 → 開盒再按重播 |
| 06 | [立體兒童百科](https://jaylooloomi.github.io/vtuber-playbox/games/paper-encyclopedia/?play=1) | 打開太陽系 → 點太陽，再回答哪個是恆星，選太陽 → 完成另外兩題，地球選有液態海洋，火星選紅色星球 |
| 07 | [情境英文單字](https://jaylooloomi.github.io/vtuber-playbox/games/paper-english/?play=1) | 進入農場 → 點蘋果再選聽音 → 依 apple、duck、cow 順序選對三張圖 |
| 08 | [歷史紙雕劇場](https://jaylooloomi.github.io/vtuber-playbox/games/paper-history/?play=1) | 選 1887 年 → 滑到 1891 再到 1893 → 開啟首末比較 |
| 09 | [世界地圖探索](https://jaylooloomi.github.io/vtuber-playbox/games/paper-map/?play=1) | 選日本 → 選法國，再點巴黎鐵塔 → 再訪台灣與埃及 |
| 10 | [數學與邏輯遊戲](https://jaylooloomi.github.io/vtuber-playbox/games/paper-math/?play=1) | 選六顆分三盤 → 分成 3、2、1 後檢查 → 第一盤移一顆到第三盤再檢查 |
| 11 | [專注療癒農場](https://jaylooloomi.github.io/vtuber-playbox/games/paper-farm/?play=1) | 選測試模式 10 秒並播種 → 倒數剩 5 秒時暫停，等待 3 秒 → 繼續至歸零，重新整理 |
| 12 | [夢想小島](https://jaylooloomi.github.io/vtuber-playbox/games/paper-island/?play=1) | 開啟 4×4 島嶼，選小屋 → 小屋放 A1，樹放 B2，將樹移到 C2 後撤銷 → 下載配置，清空後匯入 |
| 13 | [紙雕尋寶解謎](https://jaylooloomi.github.io/vtuber-playbox/games/paper-hunt/?play=1) | 開啟圖書館 → 點書背羽毛與燈下鑰匙 → 按提示，在窗邊找到星星再開箱 |
| 14 | [紙雕電子寵物](https://jaylooloomi.github.io/vtuber-playbox/games/paper-pet/?play=1) | 開始照顧小貓 → 餵一次再玩一次 → 換藍色貓窩後重開 |
| 15 | [療癒桌面](https://jaylooloomi.github.io/vtuber-playbox/games/paper-ambient/?play=1) | 開啟雨天咖啡廳 → 開聲音，調到 30%，開始 1 分鐘計時 → 切到雪山木屋，等倒數結束 |
| 16 | [結婚電子喜帖](https://jaylooloomi.github.io/vtuber-playbox/games/paper-wedding/?play=1) | 填安與樂、2030-05-20、星光廳 → 訪客填小林、出席、2 人 → 下載回覆文字檔並開啟 |
| 17 | [旅遊行程導覽](https://jaylooloomi.github.io/vtuber-playbox/games/paper-travel/?play=1) | 載入京都兩日範例 → 把清水寺移到第二天最前面 → 開啟列印預覽 |
| 18 | [品牌故事網站](https://jaylooloomi.github.io/vtuber-playbox/games/paper-brand/?play=1) | 開啟示範品牌首頁 → 直接選第 3 幕 → 進到沖煮，點查看商品 |
| 19 | [紙雕短影音生成器](https://jaylooloomi.github.io/vtuber-playbox/games/paper-video/?play=1) | 逐行輸入日出、飛翔、晚霞 → 預覽並停在第 4 秒 → 在支援錄製的桌面 Chrome 匯出並重新載入影片 |
| 20 | [萬物立體書編輯器](https://jaylooloomi.github.io/vtuber-playbox/games/paper-studio/?play=1) | 輸入小米和兔子去森林找星星 → 把第二頁改成找到星星，移到第一頁 → 下載版本 1 的 JSON，在空白編輯器匯入並翻完 |

## 支援範圍

- 遊戲使用繁體中文。場景採用多層紙片、印刷地景、透視摺頁與可選紙聲。素材生成方式見 [紙雕美術](../scripts/paper-art/README.md)。環境音由 Web Audio 在裝置合成。
- 首次進入須由伺服器載入。遊戲資源載入後可離線互動，沒有離線重新整理快取。每款使用自己的 localStorage 鍵，照片存於 IndexedDB。共用裝置請在離開前清除資料。
- 第 01、20 款使用本機模板。朗讀只選本機語音，有些裝置沒有對應語系。第 16 款只下載回覆檔，需自行交付。
- 第 19 款每行 1 至 16 字。先按「製作分鏡」再匯出。支援 WebCodecs VP8 時，以每秒 12 幀輸出 108 幀 WebM 無聲影片。其他裝置改用即時錄影，請保持分頁在前景，長度與格式取決於裝置效能及支援。缺少 MediaRecorder 時可下載 PNG，可能需允許多檔下載。
- 育兒、情緒及教育內容供親子共玩。旅遊路線為示意圖。

## 開發與重測

遊戲入口在 `games/paper-*/index.html`。目錄與 Vite 共用 `src/portal/paperCatalog.ts`，行為和視覺在 `src/paper/`。以下使用 Node 24、Python Playwright 及系統 Chromium，安裝 ffprobe 可另驗證影片末幀時間。

```sh
npm ci
npm test
VITE_BASE_PATH=/vtuber-playbox/ npm run build
VITE_BASE_PATH=/vtuber-playbox/ npm run preview -- --host 127.0.0.1 --port 8348
```

在另一個終端執行以下命令。以 PLAYBOX_URL 環境變數指定其他測試站時，網址須包含結尾斜線。

```sh
python scripts/paper-check.py
python scripts/paper-fallback.py
```

第一支程式從大廳讀取 20 條連結，在 375 及 1280 像素視窗操作，檢查離線互動、重新載入與清除。可在命令末尾加 1 至 20 的編號重測特定作品。第二支檢查語音、音訊、影片 API 缺失與禁止儲存的情境。這些是 Chromium 回歸測試，未涵蓋所有實體行動裝置及輔助技術。

## 睡前閱讀與離線書架

- 連線時開書，選「離線下載」並等候「已下載」。第一次會一併儲存書架、閱讀器與共用插畫。每冊都包含四語旁白。離線時用相同瀏覽器開啟 [已下載](https://jaylooloomi.github.io/vtuber-playbox/#paper-offline)。
- 再按「已下載」並確認，可移除此書的離線檔。其他已下載故事需要的檔案會保留。瀏覽器可能在空間不足時清除資料，出門前可先斷網試讀。
- 書架和閱讀器的愛心共用同一份收藏。「最近閱讀」依開書順序排列，清空列表不會取消收藏或清除書籤。這些資料不跨裝置同步。
- 月亮按鈕可設定 10、20 或 30 分鐘，也可取消。倒數依同一分頁的截止時間計算，換書或切換語言不會重設。系統凍結分頁時，回到閱讀器後會再檢查時間。

### 瀏覽器回歸測試

使用 HTTPS 或 localhost 上的正式建置。開發伺服器沒有建置時產生的資源索引。安裝 Python Playwright 和 Chromium 後，將 PLAYBOX_URL 設為有尾斜線的站點根網址，分別以 STORY_MOBILE=0 和 STORY_MOBILE=1 執行：

- `python scripts/story-offline.py` 逐冊下載，關閉原分頁，斷網後確認四語播放、字幕、音量訊號與共用素材。
- `python scripts/story-sleep.py` 驗證倒數、取消與到期停止。
- `python scripts/story-library.py` 驗證跨分頁收藏同步、最近閱讀與清空紀錄。
