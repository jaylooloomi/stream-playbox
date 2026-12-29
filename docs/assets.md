# 素材來源、授權清單與寫實升級評估（`docs/assets.md`）

### 《暮森棋譚》介紹頁

`public/duskwood/forest.webp` 為 2026-12-29 使用 OpenAI ImageGen 依文字提示為本專案生成的燭光森林棋盤，未提供參考圖。生成紀錄 `exec-c2bf65ae-3d7b-4fc0-bd1f-f75a88b43ed9`，以 FFmpeg 轉為 WebP。依 [OpenAI 使用條款「Ownership of content」](https://openai.com/policies/terms-of-use/)，在適用法律允許範圍內，輸出權利歸使用者，可用於本專案發布。未採購第三方素材。

### 《磁力排珠筆》第四十三輪

杯子、蘋果、月亮、花朵、燈泡、鑰匙、汽車、聖誕樹八個圖案為本專案自行撰寫的向量路徑。揭曉音階、倒數與選項提示音由 Web Audio 即時合成。未加入外部圖片、音檔、模型或付費素材。[測試附件](bead-pen-projection/README.md)為本遊戲截圖與量測數據。

### 《磁力排珠筆》第四十二輪

筆珠高光、盤面快取、陰影與鄰珠顫動使用本遊戲既有 Three.js 幾何與自製程式材質。撞擊與抹平聲由專案內 Web Audio 合成，沿用原有配樂。未加入外部模型、音檔或付費素材。[測試附件](bead-pen-motion/README.md) 的截圖取自本遊戲，波形與表格取自本輪量測。參考直播只做本機動作比對，文件提供時間連結，未收錄影片畫面與聲音。

> 本文件記錄《喵的破壞王（Paw-ty Crasher）》第一階段（Scene 01 寫實視覺驗證）實際使用的所有 3D 模型、PBR 貼圖與 HDRI 來源與授權，並提供免費／付費寫實角色升級選項比較。所有已採用素材均為合法授權（**CC0 1.0 Public Domain** 或本專案原創程式化素材），未經主人批准不進行任何付費採購。

---

## 1. 第一階段實際採用素材清單（100% CC0 / 原創）

| 檔案路徑 | 用途 | 原始來源 | 授權條款 | 壓縮後大小 / 面數 | 修改說明 |
|---|---|---|---|---|---|
| `public/assets/models/cat_orange.glb` | 前景主角橘貓（55 根骨骼、5 組動畫） | [Grab3D — Maine Coon Cat (Rigged)](https://grab3d.com/models/animals/maine-coon-cat/) | **CC0 1.0**（可商用、免署名） | 2,853 KB / 64,230 tris | 減面（300k→64k）、Meshopt 壓縮、1K WebP、色域校準為暖橘白虎斑 |
| `public/assets/models/owner_olive.glb` | 背景工作主人（24 根骨骼） | [Grab3D — Man in T-Shirt (Rigged)](https://grab3d.com/models/characters/man-in-t-shirt/) | **CC0 1.0**（可商用、免署名） | 608 KB / 27,000 tris | 減面（300k→27k）、Meshopt 壓縮、1K WebP、上衣校準橄欖綠＋深黑髮 |
| `public/assets/models/owner_woman.glb` | 女生房間專屬女主人（54 根骨骼含五指） | [Grab3D — Casual Woman (Rigged)](https://grab3d.com/models/characters/woman/) | **CC0 1.0**（可商用、免署名） | 2,175 KB / 67,727 tris | 減面（242k→68k 保留臉部柔順度）、Meshopt 壓縮、保留 2K 質感與完整五指骨架，於女生房間按需懶載入 |
| `public/assets/models/office_chair_dark.glb` | 主人黑色辦公椅 | [Grab3D — Office Chair](https://grab3d.com/models/furniture/office-chair/) | **CC0 1.0**（可商用、免署名） | 179 KB / 10,838 tris | Meshopt 壓縮、512px WebP、色調校準為深炭黑 |
| `public/assets/models/bookshelf_teal.glb` | 右側深青色書櫃（含植栽） | [Grab3D — Bookshelf](https://grab3d.com/models/furniture/bookshelf/) | **CC0 1.0**（可商用、免署名） | 420 KB / 13,533 tris | Meshopt 壓縮、512px WebP、木作色調校準深青綠（保留綠葉原色） |
| `public/assets/models/houseplant_opt.glb` | 左側窗邊盆栽組 | [Grab3D — Houseplant Set](https://grab3d.com/models/furniture/houseplant-set/) | **CC0 1.0**（可商用、免署名） | 226 KB / 10,986 tris | Meshopt 壓縮、512px WebP |
| `public/assets/models/eraser_pink.glb` | 前景桌面粉紅橡皮擦 | [Grab3D — Erasers](https://grab3d.com/models/props/eraser/) | **CC0 1.0**（可商用、免署名） | 24 KB / 1,432 tris | Meshopt 壓縮、256px WebP、校準柔和粉紅色 |
| `public/assets/models/desk_lamp.glb` | 左側建築師折疊桌燈 | [Poly Haven — `desk_lamp_arm_01`](https://polyhaven.com/a/desk_lamp_arm_01) | **CC0 1.0**（可商用、免署名） | 297 KB / 15,665 tris | 打包為單一 Meshopt GLB、512px WebP |
| `public/assets/models/vintage_camera.glb` | 書櫃復古底片單眼相機 | [Poly Haven — `Camera_01`](https://polyhaven.com/a/Camera_01) | **CC0 1.0**（可商用、免署名） | 441 KB / 13,491 tris | 打包為單一 Meshopt GLB、512px WebP |
| `public/assets/models/books_set.glb` | 書櫃精裝書組 | [Poly Haven — `book_encyclopedia_set_01`](https://polyhaven.com/a/book_encyclopedia_set_01) | **CC0 1.0**（可商用、免署名） | 602 KB / 40,166 tris | 打包為單一 Meshopt GLB、512px WebP |
| `public/assets/textures/walnut/*.jpg` | 胡桃木桌面 PBR（Diffuse / Normal / Rough） | [Poly Haven — `black_walnut_veneer_01`](https://polyhaven.com/a/black_walnut_veneer_01) | **CC0 1.0**（可商用、免署名） | 1,680 KB (1K × 3) | 原檔 1K JPG 直接載入 |
| `public/assets/hdri/pine_attic_1k.hdr` | 暖色室內 HDRI 環境光（IBL） | [Poly Haven — `pine_attic`](https://polyhaven.com/a/pine_attic) | **CC0 1.0**（可商用、免署名） | 1,606 KB (1K HDR) | 透過 `PMREMGenerator` 預濾為環境貼圖 |
| `src/scene/mugFactory.ts`、`proceduralMaps.ts` | 芥末黃釉面馬克杯、窗外台北 101 夕陽天際線、雙分割電腦螢幕貼圖 | 本專案原創程式化建置 | 專案自有 | — | 嚴格不使用概念圖當背景 |

> 《貓貓存錢屋》的 3D 模型未新增外部素材：貓、房子與硬幣皆為程式生成（貓見 `src/cat-bank/toycat.ts`）；人手取自 `owner_woman.glb`（以 `tools/cat-bank-hand/cut.mjs` 切成 `cat_bank_hand.glb`，貼圖縮到 1K，920 KB）。背景音樂與環境音（`public/audio/cat-bank/`）為原創旋律、以 `tools/cat-bank-music/` 合成，無取樣與外部素材。

### 《貓貓存錢屋》音效錄音（全部 CC0 1.0）

真實錄音，取自 [FSD50K](https://huggingface.co/datasets/Fhrozen/FSD50k) 中逐段標示 **CC0 1.0** 的音檔（授權依該資料集的 `*_clips_info_FSD50K.json`），以 `tools/cat-bank-sfx/build.sh` 剪輯。CC0 免署名，仍列出作者致謝。介面音效仍為程式合成。

| `public/audio/cat-bank/sfx/` | Freesound 編號 | 作者 | 原始名稱 |
|---|---|---|---|
| ask-1 | 192046 | Wdfourtee | Catroom_Meow_3 |
| ask-2 | 110010 | tuberatanka | cat meow II |
| ask-3 | 192048 | Wdfourtee | Catroom_Meow_1 |
| happy-1 | 156643 | Yoyodaman234 | catmeow1 |
| happy-2 | 262312 | steffcaffrey | Cat Meow1 |
| happy-3 | 412017 | skymary | cat meow short |
| happy-4 | 262314 | steffcaffrey | Cat Meow3 |
| chirp-3 | 262313 | steffcaffrey | Cat Meow2 |
| yelp-3 | 66513 | freemaster2 | meow4 |
| chirp-1 | 262308 | steffcaffrey | Cat Happy Purr/Twit3 |
| chirp-2 | 401930 | zxin | Meow (isolated) |
| yelp-2 | 66515 | freemaster2 | meow6 |
| purr-2 | 393895 | Rodzuz | Cat purr |
| yelp-1 | 362953 | josepharaoh99 | Cat Call (Meow) |
| purr-1 | 182854 | pitchtwit | Mozza the cat (purring close mic.) |
| door-1、door-2、open-1 | 382665 | bbrocer | Close Cabinet Drawer_medium pitch |
| coin-1 | 423337 | greenvwbeetle | Clad Quarter 6 |
| coin-2 | 349275 | Adam_N | Coin on coins_03 |
| coin-3 | 349274 | Adam_N | Coin on coins_04 |
| coin-4 | 349276 | Adam_N | Coin on coins_02 |
| tin-3 | 184738 | NickMorris | CoinDrop1（開頭疊上降調的 184741，才有敲擊感） |
| tin-1 | 184741 | NickMorris | CoinDrop5 |
| tin-2 | 184735 | NickMorris | CoinDrop3 |

> 資產自動化壓縮與校準腳本位於 `scripts/optimize-assets.mjs`（使用 `@gltf-transform` + `meshoptimizer` + `sharp`）。

> 《陀螺擂台》（`src/spin-arena/`）的模型、貼圖、環境反射與碰撞等操作音效由程式即時生成。另有六個預錄配樂與環境音檔，來源與散布查核見下方「陀螺擂台配樂與環境聲」；大廳封面 `public/portal/thumb-spin.jpg` 為遊戲實機畫面。介面字體沿用 Google Fonts 的 Noto Sans TC／Noto Serif TC（SIL OFL 1.1）。

---

## 2. 寫實主角升級選項調查（免費 vs 付費比較）

為在第二階段（Scene 02–05，含近距離舔爪與主人轉頭正面表情）將視覺品質推至最接近五張概念圖，以下列出合法可用的免費與付費升級選項供主人評估（**未經批准不採購**）：

### A. 寫實短毛橘白虎斑貓（含完整骨骼＋臉部表情＋白掌特寫）

| 方案 | 來源 / 範例 | 預估費用 | 授權條款 | 品質與優缺點分析 |
|---|---|---|---|---|
| **免費方案 1（目前採用）** | [Grab3D Maine Coon Cat Rigged](https://grab3d.com/models/animals/maine-coon-cat/) | 免費 | CC0 1.0 | 已有 55 根骨骼與 5 組動畫、毛髮細節真實；但品種偏長毛緬因貓（耳尖毛與蓬鬆胸毛），趴姿時較遮擋雙前白掌，且缺少閉眼／吐舌 Blendshapes。 |
| **免費方案 2（Blender 精修）** | [Grab3D Tabby Cat](https://grab3d.com/models/animals/cat/) + Blender 自製 Rigify 骨骼與 Blendshapes | 免費 | CC0 1.0 | 外觀為正宗短毛家貓（白胸白掌、圓耳），最貼近 `01-opening.png`；但原始檔無骨骼，需在 Blender 補做骨架綁定、橘色紋理重繪與眨眼／舔爪／驚恐表情 Blendshapes。 |
| **付費方案 1（高 CP 值商用）** | [CGTrader — Realistic Rigged Orange Tabby Cat (PBR/GLB)](https://www.cgtrader.com/rigged-3d-models/cat) | 約 US\$18–\$45 | Royalty-Free 商用授權 | 專為即時引擎最佳化（15k–35k tris）、含 Hair Cards 短毛輪廓、標準骨架與多組基礎動作；導入後需於 Blender 調整成 9:16 特寫表情與推杯／舔爪動畫。 |
| **付費方案 2（影視／頂級遊戲級）** | [TurboSquid — Cat Orange Tabby Rigged Animated](https://www.turbosquid.com/3d-models/cat-orange-tabby-rigged-animated-3d-model-2114385) | 約 US\$60–\$140 | TurboSquid 3D Model License（商用） | 解剖比例、琥珀眼球折射、毛髮卡片與表情控制最接近 `01`–`05` 概念圖；但原始多為 Blender/Maya 格式，需轉換烘焙貼圖並以 Meshopt 減面才能順跑手機 WebGL2。 |

### B. 寫實成年東亞男性（含正面懷疑／生氣表情與抱貓骨架）

| 方案 | 來源 / 範例 | 預估費用 | 授權條款 | 品質與優缺點分析 |
|---|---|---|---|---|
| **免費方案 1（目前採用）** | [Grab3D Man in T-Shirt Rigged](https://grab3d.com/models/characters/man-in-t-shirt/) | 免費 | CC0 1.0 | Scene 01 背面工作姿態與橄欖綠 T-shirt 還原度極高；但原始臉部貼圖為歐美蓄鬍男性，進入 Scene 04/05 正面轉頭與抱貓時與概念圖（清秀東亞男性）有落差。 |
| **免費方案 2（強烈推薦無預算升級）** | [MakeHuman / MPFB 2](https://static.makehumancommunity.org/mpfb.html)（CC0 系統資產包） | 免費 | **CC0 1.0**（匯出 GLB 可商用免署名） | 可精準捏塑東亞成年男性臉型、凌亂黑短髮、橄欖綠 T-shirt、乾淨無鬍鬚皮膚，且內建 52 表情骨架／Blendshapes（皺眉懷疑、生氣、眨眼）與 Mixamo 相容骨架，最適合 Scene 04/05！ |
| **付費方案（快速商用）** | CGTrader / Fab 寫實亞洲男性（含 ARKit 表情 Blendshapes） | 約 US\$25–\$65 | Royalty-Free / Fab Standard | 開箱即用、皮膚毛孔 PBR 與皺眉表情最自然；需核對單檔權限允許 WebGL 前端分發（不可轉售原始檔）。 |

## 糖砂書房・砂聲與收筆

- `src/sugar-sand/friction.js` 即時合成砂粒摩擦聲，沒有錄音、取樣或生成音檔。漣漪與結算大糖花由自製著色器、CSS 及既有筆跡繪出。
- `docs/sugar-sand-flow/` 只有自有遊戲畫面、聲音量測與試玩紀錄。沒有新增付費素材。

## 糖砂書房・花心接力

- `games/sugar-sand/tap.svg` 為自繪點按手勢。`bloom.css` 以 CSS 及系統字元繪出收藏章、框線及動態。回看小圖由 `src/sugar-sand/bloom.ts` 依既有自製筆跡產生，沒有新增字帖、外部字型、圖庫、音樂或付費資產。
- `docs/sugar-sand-bloom/` 只有自有遊戲與大廳的測試畫面、量測及試玩文件。

## 糖砂書房整晚搶答

- `src/sugar-sand/night.ts` 的 21 個新字為自行繪製的筆畫控制點，部分偏旁共用原字帖。參照[教育部筆順](https://stroke-order.learningweb.moe.edu.tw/)及 [g0v 筆順資料](https://github.com/g0v/zh-stroke-data)核對筆數和方向。沒有匯入字形輪廓、筆跡檔或字型。
- `games/sugar-sand/live.css` 的六瓣糖花、金珠、花心及動畫為自製 CSS。推砂使用 `src/sugar-sand/ridge.ts` 的自製砂脊。沒有新增外部遊戲素材、付費素材或音源。
- `docs/sugar-sand-night/` 的圖為本專案遊戲實拍截圖與排版。短片只供本機動作與角度比對，不含在遊戲或提交的圖檔內，見[來源](sugar-sand-references.md)。

## 潮風滑車音訊

`public/luge/audio/A.mp3` 至 `E.mp3` 為本專案使用 OpenAI Sound 生成的五首原創器樂，`F.mp3` 為同工具生成的海岸環境錄音風格音效。製作過程未引用影片原聲、第三方音樂或購買素材。剪輯與輸出紀錄見 [潮風電台](coast-rush.md#潮風電台)。

---

## 星際方塊 PK

第十六輪的六種落塊與攻防音、領先雙音、操作音與危險節拍由本專案以 Web Audio 振盪器與包絡合成，立體聲定位和混音沿用現有音訊匯流排。碎片、形變、外框及提示以 Three.js 幾何、CSS 和文字自製。 `docs/ink-drop/feel/` 收錄本機遊戲截圖、原創音效離線錄音、分析圖與數據，不含外部錄音或新購素材。

第十八輪的星域背景 `games/ink-drop/art/wide.webp`、`tall.webp` 由本專案自寫著色器 `scripts/ink-drop-stage.js` 離線算圖，沒有外部圖像。全身角色與光影為手寫 SVG。英數字型 `games/ink-drop/art/orbit.woff2` 是 Chakra Petch Bold 子集，SIL Open Font License 1.1，隨附同目錄 `OFL.txt`，可商用。 `docs/ink-drop/studio/` 為本遊戲截圖與模擬統計。未購買素材。

第十七輪的星徽、心跳線、表情、手勢以本專案手寫 SVG 路徑繪製，角色動作、小目標卡及指標使用自製 CSS。沿用遊戲既有音樂與音效，未引入新音訊、外部圖像、付費素材或字型。 `docs/ink-drop/rookie/` 為自有實機截圖、遊戲圖示盲測圖、匿名操作與統計資料。

第十五輪的練習按鈕、首消提示和勝負說明由本專案以 HTML、CSS 與文字自製。題碼沿用既有編碼器，只把計算移到 Worker。 `docs/ink-drop/live/` 的圖片為本遊戲本機測試截圖，數據來自本機測量，未新增外部影音或付費素材。

| 項目 | 來源 | 使用方式 |
| --- | --- | --- |
| 棋盤、攻擊光束與升行、方向標記、角色表情 | 本專案以 Three.js、CSS、SVG 繪製 | 專案自製，無外部貼圖 |
| `public/ink-drop/audio/` 五首配樂與 cabin 環境音 | 先前以 Sound 為本遊戲生成，曲目見試玩文件第十一輪 | 本輪沿用原檔，用 Web Audio 調整速度、淡入淡出。碰撞等短音效由程式合成 |
| 手寫字形 `duel-strokes.json` | hanzi-writer-data 2.0.1，Make Me a Hanzi 子集 | Arphic Public License，隨附 `public/ink-drop/ARPHICPL.TXT` |
| 同題 QR Code | qrcode-generator 2.0.4 在本機產生 | MIT，隨附 `public/ink-drop/qrcode-license.txt` |
| 第十四輪測試圖與資料 | 本遊戲本機正式建置實機擷取、模擬輸出 | 自製測試紀錄，未擷取參考直播的畫面或音訊 |

## 《垃圾車等等我》（`src/stair-drop/`）

沒有使用外部模型或貼圖。

| 項目 | 來源 | 授權 |
|---|---|---|
| 主角、平台、背景、垃圾車、招牌與所有材質 | 本專案以 Three.js 基本形狀與 Canvas 程式生成 | 專案自有 |
| 音效 | 本專案以 Web Audio 即時合成 | 專案自有 |
| 五首場景配樂與巷弄環境音 | OpenAI Sound 為本遊戲生成，剪輯循環、調整音量後輸出至 public/stair-drop/audio/ | 依 OpenAI 使用條款 |
| 封面 `public/portal/thumb-stair-drop.jpg` | 遊戲實機畫面（放大運鏡）加遊戲內標題字 | 專案自有 |
| 字型子集 `src/cat-bank/fonts/`（Zen Maru Gothic、Noto Sans TC 的 700／900） | [google/fonts](https://github.com/google/fonts/tree/main/ofl)；用 `pyftsubset --text-file` 只留遊戲用到的字（`chars.txt`：Zen 有的字用 Zen，其餘用 Noto），避免分段下載時粗細不一、離線也能顯示 | SIL OFL 1.1（授權全文附在同一資料夾） |

### 陀螺擂台配樂與環境聲

public/spin-audio/ 的六段音訊由 OpenAI Sound 依原創文字描述生成，經 FFmpeg 響度處理與淡入淡出後轉成 128 kbps MP3。合計約 2.1 MB。金屬碰撞等音效仍由 Web Audio 合成。

六檔均來自 OpenAI Sound 的文字生成，未提供參考錄音或人聲樣本。以原始 WAV 重跑 FFmpeg（響度 −17 LUFS、峰值 −2 dBTP、淡入 25 ms、淡出 60 ms、44.1 kHz），六檔 SHA-256 均與提交 375cfc6 的 MP3 一致。下列為生成描述摘要，原檔及私人續作資料未放入公開倉庫。

| 檔案 | 生成來源與內容 | 公開遊戲散布依據 |
|---|---|---|
| A.mp3 | Sound，20 秒，96 BPM 夜市放克、木質敲擊與玻璃琴 | 下列一般條款。主人已於 2026-12-27 同意隨公開遊戲散布 |
| B.mp3 | Sound，16 秒，120 BPM 拉繩準備、鼓邊與撥弦 | 同上。主人已於 2026-12-27 同意隨公開遊戲散布 |
| C.mp3 | Sound，30 秒，144 BPM 太鼓、撥弦與碎拍 | 同上。主人已於 2026-12-27 同意隨公開遊戲散布 |
| D.mp3 | Sound，24 秒，160 BPM 決勝銅管與連鼓 | 同上。主人已於 2026-12-27 同意隨公開遊戲散布 |
| E.mp3 | Sound，20 秒，96 BPM 賽後電鋼琴與刷鼓 | 同上。主人已於 2026-12-27 同意隨公開遊戲散布 |
| F.mp3 | Sound，20 秒，夜市擂台人群低語與遠處歡呼 | 同上。主人已於 2026-12-27 同意隨公開遊戲散布 |

[OpenAI 使用條款的內容所有權章節](https://openai.com/policies/terms-of-use/)說明，在適用法律允許範圍內，OpenAI 將其對輸出的權利（如有）讓與使用者。[服務條款](https://openai.com/policies/service-terms/)另有限制語音對話輸出的規定。本批為 Sound 生成的器樂及環境聲，未使用語音對話輸出。查不到生成帳戶適用的個別合約、權利人對本專案公開提供可下載 MP3 的明確授權或逐檔授權書。以上可追溯來源；主人已於 2026-12-27 同意隨公開遊戲散布，仍未查得逐檔授權書。不得標作 CC0 或可任意轉授權。

五位 AI 評審分別抽聽 4 至 5 秒，A 至 E 按一般對戰適配度評分，F 單獨按環境音評分。每項滿分 10 分，未經真人盲測。

| 檔名與用途 | 解說 | 打擊感 | 耐聽 | 手機頻段 | 觀眾 | 平均 |
|---|---:|---:|---:|---:|---:|---:|
| A 夜市暖場（標題與選角） |7|6|6|7|6.5|6.5|
| B 蓄勢（發射） |8|7|8|6|5|6.8|
| C 旋風交鋒（一般對戰） |9|9|9|9|9|9|
| D 最後一轉（決勝局與延長賽） |8|8|7|8|8.5|7.9|
| E 散場小調（結算） |5|4|6|6.5|4|5.1|
| F 場邊人群（常駐環境音） |7|7|7|8|6|7|

F 的增益設為主曲的 18%，避免人聲干擾解說。Chromium 除錯模式切換五種場景，驗證六檔解碼、靜音、暫停與恢復。
## 糖砂書房直播版

| 路徑 | 來源與用途 |
| --- | --- |
| `src/sugar-sand/audio/{piano,pluck,mist,ink,cafe}.mp3` | 2026-12-27 以 OpenAI Sound 為本專案原創生成的五首器樂情境音樂，分別為雨窗琴聲、猜一口糖、月下薄霧、墨池風、午茶時光。 |
| `src/sugar-sand/audio/rain.mp3` | 同次以 OpenAI Sound 原創生成的竹庭細雨環境音，獨立控制。六段原始音檔各 42 秒，以 FFmpeg 調整增益、首尾交疊兩秒、轉為 40 秒循環 MP3。無參考音檔、取樣歌曲、額外採購或外部串流。 |
| `src/sugar-sand/{sound,render,sand,spill,director}.ts` 與 `games/sugar-sand/live.css` | 程式自製的摩擦聲、提示音、直尺、砂粒、側光、鏡頭與答題圖案。 |
| `docs/sugar-sand-live/` | 本遊戲 Chromium 實錄、遊戲畫面截圖與本機量測。使用 [原影片連結](sugar-sand-references.md)作為動作觀察參考，未包含 YouTube 的影像或聲音。 |
| `docs/sugar-sand-live/first-look.zip` | 五秒盲測的離線 HTML，源於本遊戲正式建置，內含 Three.js 與其 MIT 授權全文。沒有影片、音樂或玩家回覆。 |

## 《日日餃子》GT 710 回歸

本輪沿用《日日餃子》原有的 Three.js 程式化手套、餡料、麵皮、餐具與桌面。新增的快取著色器、手指接觸計算、捏褶與收尾動作為本專案自製。[實機對照](qa/dumpling-gt710/contact.md)及同目錄截圖均取自本專案的遊戲畫面。無採購或新增第三方素材。[參考回放](dumpling-reference.md)只在本機比對，未收錄原片影像或聲音。

### 2026-12-28 光影與回饋

廚房反射環境、麵粉粒子、袖子與新的陰影著色器皆為程式產生，屬本專案自製。沒有新增第三方素材。

---

## 穀物慢時光 / grain-asmr

本遊戲自製素材。米粒、玉米、豆類、木筷、胡桃木桌及表面紋理以 Three.js 幾何和 Canvas 生成，碰撞聲由 Web Audio 即時合成。games/grain-asmr/audio/0–4.mp3 分別為晨光木桌、雨日茶室、田間午風、暮色咖啡與月下小院，5.mp3 為窗邊風聲與水聲。六段均由本專案以 OpenAI Sound 文字提示原創生成，無參考音源，經 FFmpeg 響度處理及轉碼。未採用直播音訊、外部取樣或付費素材。

淺碗、放大鏡框、瞄準環和碎屑均以 Three.js、Canvas 或 GLSL 自製。夾取、滑落、碎裂及點單回饋均由 Web Audio 合成。遊戲試玩證據為自有遊戲畫面和測試數據。兩支直播的標題、頻道及時間定位見[原始影片參考](grain-asmr-references.md)。

本輪新增的穀堆底層與穀粒印模為自製 Canvas 圖形。光澤、投影、邊緣處理為自製 Three.js 和 GLSL 程式，淺碗以原有自製模型預繪。八種食材的撥動、互碰、入碗、落桌聲全由 Web Audio 即時合成，未購買素材或擷取影片聲音。錄音、波形、頻譜圖和截圖皆出自本遊戲。兩支參考影片的約 02:00 畫格僅供本機對照，未納入倉庫。[並排比較頁](../games/grain-asmr/evidence/harvest/compare.html)以官方嵌入播放器和原始網址連結，遊戲本身不載入參考影片。

胡桃木桌面、碗壁陰影、碗中穀堆與得分提示均以 Canvas、Three.js 和 CSS 自製，倒數聲由 Web Audio 合成，未新增外部素材。大廳封面為遊戲實機畫面。

## 潮風滑車的動態與試玩圖

本輪的底盤懸吊、路面接縫、接觸陰影、路錐飛行與樹冠層級均由專案程式生成。docs/coast-motion 的圖檔均為本專案遊戲畫面，使用瀏覽器擷取與 FFmpeg 拼版，沒有採購或引入第三方素材。YouTube 參考影片只在本機做畫面比對，未收錄於版本庫、試玩包或遊戲，未取用音軌。

## 潮風滑車最後十秒

本輪沿用潮風電台既有授權音軌，未新增歌曲或外部素材。接縫雙擊與尾流聲由本專案 Web Audio 噪音、濾波器和增益曲線即時合成。docs/coast-finale 圖檔是本遊戲自製畫面，由瀏覽器擷取後以 FFmpeg 拼版。

## 潮風滑車的角色與轉播改版

表情、頭飾、觀眾、雨雲、彩帶與光環均由程式生成幾何，頭像由遊戲即時拍攝。揭曉重音與觀眾聲由 Web Audio 合成。未新增外部素材。

## 企鵝登登隊｜2026-12-27 直播競賽

加寬階梯、旗與鈴位置、底座陰影、頂點光照及接觸陰影皆由本專案 Three.js 幾何與自寫 GLSL 產生。踉蹌、逆風與蓄力為自製程序動畫。名牌、比賽字幕與敲鈴提示採 CSS、文字及系統字型。試玩紀錄的畫面來自本遊戲實機截圖。本輪沒有新增外部模型、貼圖、音樂、字型檔或付費素材。

### 企鵝登登隊｜守擂與選邊（2026-12-27）

本專案自製 Three.js 程式材質、階梯與滑道柔影、湖面漸層、戰績和應援介面。星號、心形及皇冠使用系統字型字元，未附字型檔。[試玩證據](stair-loop/season/README.md)取自本遊戲實機與模擬紀錄。本輪未引入第三方圖像、音訊、模型或付費素材。

守擂追加驗收 0ed92c43 使用自製湖霧插值著色器、共用頂點與本機畫面截圖，無新增外部素材。

### 企鵝登登隊｜聲音與布景（2026-12-28）

| 路徑 | 來源 |
|---|---|
| `src/stair-loop/audio/0.mp3`–`4.mp3` | 2026-12-27 以 OpenAI Sound 依原創文字描述生成的五首器樂，無歌詞、無參考音檔，FFmpeg 轉檔與首尾交疊。適用[使用條款](https://openai.com/policies/terms-of-use/)與[服務條款](https://openai.com/policies/service-terms/) |
| `src/stair-loop/audio/5.mp3` | 同次生成的湖水與風環境音 |
| `src/stair-loop/foley.ts` | 腳步、起跳、滑行、落地與鈴聲，全由 Web Audio 程式合成 |
| `src/stair-loop/props.ts` | 木屋、雪人、冰屋、燈籠、彩旗等布景，Three.js 基本形狀自製 |
| `public/portal/thumb-stair.jpg`、`docs/stair-loop/rhythm/` | 本遊戲實機截圖與量測 |

## 賽博壓縮機 CRUSH LAB

| 項目 | 來源及使用範圍 |
|---|---|
| 機台、刀齒、五十種道具與破裂表面 | 專案自製。Three.js 程序幾何、頂點色、曲面裂紋、三角薄片、果皮、液滴、警示紋及金屬反光貼圖由 src/crush/ 產生。 |
| 本輪四段壓力音、機構聲與碰撞聲 | 專案自製，Web Audio 即時合成，沿用專案原有的玻璃、蛋殼與鋁罐音檔。未新增外部錄音。 |
| 既有 public/crush-audio/ | 先前由 Sound 原創生成的五段配樂、一段機房環境及三段材質音效，詳見 [音訊紀錄](crush-audio.md)。 |
| 測試畫面、數據與封面 | 遊戲實機擷取，專案自有。測試圖位於 docs/qa/crush/。 |
| 影片 | [原始參考連結](crush-video-references.md) 僅用於比對。未嵌入第三方影片、截圖或原聲。 |

### CRUSH LAB 觀眾接手測試

[本次驗收](qa/crush/audience/README.md) 中的手機、直式連續截圖與重壓對照皆從專案實機畫布擷取。縮圖在瀏覽器內直接擷取本局畫面，沒有上傳。題目、結果標記與控制介面由專案自製，沿用現有模型與聲音。本輪沒有外購或引入第三方媒體。

### CRUSH LAB 材質聲與四語驗收

本輪 14 組三段式聲音由專案以衰減振盪器、滑音與濾波噪聲合成，見 [timbre.ts](../src/crush/timbre.ts)。沿用原有玻璃、蛋殼、鋁罐音檔。[盲測 WAV、前後錄音與操作截圖](qa/crush/sonic/README.md) 取自本遊戲，錄音關閉配樂和機房環境聲。無新增外部素材或付費項目。

### CRUSH LAB 五連壓改版

工坊背景、銘牌、檯面刀紋、陰影、水花與粉塵貼圖皆在瀏覽器以 Canvas 繪製。反光貼圖、柔光箱、裂痕著色器與各材質碎片由 `src/crush/` 的 `shards.ts`、`fx.ts`、`cracks.ts`、`stage.ts` 產生。得分提示音為 Web Audio 合成。[驗收圖](qa/crush/arcade/README.md)取自遊戲實機。無新增外部素材或付費項目。
