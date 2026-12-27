# 技術說明

從 README 移來的技術細節與程式結構。

## 程式與資產結構

```text
index.html                     # 2am 直播小遊戲 VTuber Playbox 多遊戲大廳入口（零 Three.js 秒開）
games/
  fruit-slice/index.html       # 無限切水果沙盒獨立入口
  mrt-dash/index.html          # 搶上捷運獨立入口（3D 台北捷運早八躲人＋揍人）
  bubble-rush/index.html       # 啵啵快手機獨立入口（3D 快手泡泡機，無限隨機關卡）
  cat-bank/index.html          # 貓貓存錢屋獨立入口（投幣、貓掌拖走、卡幣伸手推）
  pawty-crasher/index.html     # #01 喵的破壞王獨立入口
  snack-sneak/index.html       # #02 上課偷吃零食獨立入口
  ring-sort/index.html         # 疊環大師獨立入口（3D 木環分色解謎，無限隨機關卡＋AI 自動播放）
  stair-drop/index.html        # 垃圾車等等我獨立入口（程式在 src/stair-drop/）
  serpent-apex/                # 雙人／1P vs AI 3D 貪食蛇原始碼（獨立專案，JavaScript + Three.js）
public/
  portal/                      # 遊戲大廳封面圖（實機 3D 縮圖與向量封面）
  serpent-apex/index.html      # 雙人 3D 貪食蛇打包後單一檔案
  assets/
    hdri/                      # Poly Haven CC0 室內暖色 HDRI 環境光（pine_attic_1k.hdr）
    models/                    # Meshopt GLB 角色（含 owner_woman.glb）／家具與 Poly Haven 1K GLTF 道具
    textures/                  # Poly Haven 1K 胡桃木 PBR 貼圖（diff / nor_gl / rough）
src/
  portal/                      # 多遊戲大廳 UI 與 gamesCatalog.ts 作品目錄
  fruit-slice/                 # 無限切水果：即時網格切割、實心紋理著色器、Rapier 散落物理、循環編排
  cat-bank/                    # 貓貓存錢屋：choreography.ts 亂數編舞、simulation.ts 循環導演、scene3d.ts 場景
  ring-sort/                   # 疊環大師（puzzle.ts 求解器保證有解、rings.ts 漆面木環、pile.ts Rapier 環堆）
  engine/                      # 共用「躲視線引擎」（五態狀態機、3 秒線性難度內插、計分、重播驗算）
  i18n/                        # 集中多語系檔（繁體中文 / English / 日本語）
  skins/
    cat/                       # 第一款「喵的破壞王」（含 floorShatterSystem.ts 地板破碎 PiP 與 2-Bone IK）
    snack/                     # 第二款「上課偷吃零食」（教室場景、老師、零食與咀嚼噪音條）
  marble-loop/                 # 木軌彈珠沙盒（layout 機構幾何、simulation 物理、scene3d 畫面）
  ui/                          # 程式化音效、9:16 分享戰績圖、排名驗證介面
worker/                        # Cloudflare Workers + D1 分數重播驗算與 Origin 檢查 API
```

## 視覺與技術特色（喵的破壞王）

- **純 Three.js（WebGL2）寫實 3D 書房場景（2 種房間 × 3 種時段即時切換）**：對齊台北 101 夕陽百葉窗書房概念圖（[docs/concept/](concept/01-opening.png)），支援 **男主書房／女生房間** × **白天／傍晚／晚上** 共 6 種即時光影與佈景切換，整合 Poly Haven 真實 HDRI（`pine_attic_1k.hdr`）、胡桃木／淺橡木 PBR 貼圖、30 片 `InstancedMesh` 木質百葉窗、體積丁達爾光束、柔焦微塵、窗邊紗簾、暖金閃爍串燈與雙分割螢幕書房佈景。
- **GPU 關節蒙皮順毛橘白貓 ＋ 雙主角（24 骨男主 × 54 骨五指女主人）**：採用 CC0 短毛家貓（`cat_shorthair_opt.glb`）搭配三段關節推物動作與 GLSL 體積順毛；切換至「🌸 女生房間」自動按需懶載入 Grab3D CC0 54 骨五指女主人（`owner_woman.glb`），支援 3D 耳側發光琥珀 `<<` 預兆箭頭與 2-Bone IK 三種瘋狂嚕貓懲罰（揉麻糬臉／高速搓毛／抱起吸貓肚＋掙扎反效果互動）。
- **懶載入 Rapier 3D 剛體 ＋ 右下角即時 3D「地板破碎特寫（Floor Crash-Cam PiP）」**：物件推落瞬間於右下角以單 WebGL Context Scissor 實時呈現落地碎裂，依材質呈現咖啡漬＋斷裂杯柄、筆電蛛網裂屏＋電火花＋飛散按鍵、盆栽泥土與公仔金光衝擊波，且**地板殘骸會整局持續累積**。
- **高效能批次合併 ＋ 三段畫質切換（`HD / MD / LD`）**：靜態 GLB 依材質自動合併、常春藤批次實例化，將單幀 Draw Calls 壓至 `111–130`，並內建 `?debug=1` 即時效能監控。
- **深色霧面毛玻璃極簡 HUD ＋ 拍立得戰績分享卡**：不遮擋前景桌面與貓掌互動，支援繁中／英／日三語、客製 SVG 結局徽章與 9:16 現場拍立得戰績圖下載分享。

## 啵啵快手機（Pop Rush）

3-4-3 十顆泡泡的 3D 快手機，亮哪顆按哪顆，沒有最後一關。原始碼在 `src/bubble-rush/`，機身、道具、桌布與音效全部由程式產生，沒有外部素材。

- **模式**：開始挑戰（三顆心）、每日挑戰（台灣時間，當天大家同一組關卡）、紓壓模式（不計時）、自動播放（機器自己一直玩，適合直播掛台）。
- **音樂**：五種曲風、八種房間環境聲，全部程式即時合成，沒有外部素材。預設隨房子搭配，暫停或結算時可切換。評分見 [docs/bubble-rush-audio.md](bubble-rush-audio.md)。
- **下戰帖**：結算可分享戰績圖與 `?duel=種子&beat=關數` 連結，對方玩到同一組關卡。
- **平衡**：`src/bubble-rush/playtest.ts` 以模擬玩家量測每局長度，測試會擋下過長或過短的調整。後續規劃見 [docs/bubble-rush-roadmap.md](bubble-rush-roadmap.md)。
- **每關亂數**：手工底圖 → 鏡射 → 突變 0–2 顆；玩法共七種，相鄰兩關玩法與燈型必不相同。每 3 關翻面換機（7 種造型 × 18 組配色，其中一半是彩虹／橫排／雙色的多色泡泡機），LED、角度、桌上雜物也會變。
- **每次進場換房子**：台灣老厝、京都和室、糖果屋、森林木屋、太空艙、海邊小屋、公主城堡、南瓜鬼屋，各 3 種配色 × 日／夕／夜。房子、機型、機色保證都跟上次進場不同；遊戲中每 9 關開門搬家一次。
- **操作**：點擊／多指觸控，或鍵盤 `W E R`／`A S D F`／`Z X C`；`P` 暫停、`M` 靜音。
- **除錯參數**：`?seed=5` 固定亂數、`?q=0..2` 鎖定畫質、`?debug=1` 顯示狀態。
