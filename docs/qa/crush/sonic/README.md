# CRUSH LAB｜材質聲、在地化與長測

原版 3fcc45a。使用 GT 710 的有介面 Chrome 與 production 預覽，每次只開一個測試視窗。先操作原版，從 Web Audio 最後的壓縮器輸出錄製，關閉情境配樂和機房聲。保留實際物件與機台聲。以 48 kHz 雙聲道錄製，聽取時轉為 16 kHz 單聲道。

## 改前觀察

依序壓西瓜、手機、冰、紙疊、木箱、馬克杯、海綿、交通錐、玻璃瓶、雞蛋、汽水罐、紅蘋果、番茄、彩虹千層蛋糕、籃球、彈力球、紅磚、六角螺帽、陶瓷磚疊、螺栓。前十件再各絞一次。原版最像的五對如下。

1. 西瓜與番茄只有一記低沉爆聲，聽不到外皮和果汁的差別。
2. 冰和馬克杯都是短促高頻爆響，沒有不同的落地餘音。
3. 木箱和影印紙都是一串規律硬敲。
4. 六角螺帽與螺栓只有瞬間的高頻脈衝，聽不出重量。
5. 海綿與交通錐都像同一個鈍擊，送入刀軸後尤其相似。

最不舒服的是陶瓷、冰的突然尖爆，紙疊反覆硬敲，以及機台低頻長時間蓋過材質。降低通用爆音、屈曲敲擊與馬達增益，保留玻璃、蛋與罐子原有音檔。原版 [中文介面逐行盤點](before-ui.txt) 包含物件、分類、標籤、混音台、挑戰、匯入錯誤與動態片語。390 × 844 原版 [出題](before/0.jpg)、[揭曉](before/1.jpg)、[選位](before/2.jpg)、[完成](before/3.jpg)，原本就能三次接手，但有按鈕不足 44 px。

## 聲音與盲測

[聲音家族與程序合成](../../../../src/crush/timbre.ts) 以配方順序對應 50 件。共有西瓜、果物、木質、泡棉、陶瓷、蛋、冰、橡膠、塑膠、紙、罐、玻璃、手機、鋼材 14 組。三段分別生成較長受壓、短臨界及釋放聲。共用同一組底聲的道具可能較相似。音高含每次亂數和配方差異，音量受負載和碎片量影響，壓碎後由左右越界量調整聲像。刀軸依抓住、反扭、吞入觸發材質聲。沒有增加物件或改動四段行程。

三位沒有繼承開發紀錄的子代理只讀取隨機編號 WAV，每組八選項各限用一次。先交原版答案，再聽修改版，全程沒有提供正解。初次改版 16/24，後續三版分別 14、15、15 分，容易混淆海綿、木箱、紙和塑膠。修正海綿排氣起音、木箱低頻、紙張摩擦和中空塑膠脆響後重新打亂順序。最後一版為 **22/24**。這是同三位 AI 重複聽取的結果，有熟悉效應，不是新受試者或真人聽力研究。

| 版本 | 出題順序 | A | B | C |
|---|---|---|---|---|
| 原版 | 杯、錐、木、紙、綿、冰、手機、瓜 | 瓜、綿、木、紙、錐、冰、杯、手機 | 手機、綿、木、紙、瓜、冰、杯、錐 | 杯、綿、木、紙、瓜、冰、手機、錐 |
| 最後 | 冰、手機、杯、瓜、木、錐、綿、紙 | 冰、手機、杯、瓜、紙、錐、綿、木 | 全對 | 全對 |

原版 3+3+5=11，最後 6+8+8=22。八件完全相同，為避免依序記答案，順序有換。[音檔](blind) 已整理成相同次序方便比較，檔名 0 為原版，5 為最後版，末碼按最後版順序 0–7 排列。最初盲測原版的順序以上表為準。

## 觸控與語言

讀取 lang、pawty_portal_locale、pawty_locale，預設繁中。依介面語系轉換靜態文字、選項、無障礙標籤、動態結果和提示，保留使用者檔名。[語言表](../../../../src/crush/language.ts) 以長片語優先比對。日後更動中文文案要同步更新字典。

[20 次實測紀錄](screens/report.json) 按韓文、英文、日文、繁中，各做 320×568、390×844、1280×720、1080×1920、再一次 390×844。由瀏覽器觸控模擬按下猜測，揭曉後按接手、偏右和下壓，20 次都完成且偏心值 0.65，未重試。可見控制項檢查寬高、文字捲動尺寸與視窗邊界，記錄 0 個異常。落點控制列移到直式畫面上方，避開下半部道具。這是觸控模擬，沒有量真人誤觸率。

| 語系與尺寸 | 題目 | 破裂 | 答案 | 選位 | 並排 |
|---|---|---|---|---|---|
| ko 320×568 | [ask](screens/0-ask.jpg) | [burst](screens/0-burst.jpg) | [result](screens/0-result.jpg) | [setup](screens/0-setup.jpg) | [done](screens/0-done.jpg) |
| ko 390×844 | [ask](screens/1-ask.jpg) | [burst](screens/1-burst.jpg) | [result](screens/1-result.jpg) | [setup](screens/1-setup.jpg) | [done](screens/1-done.jpg) |
| ko 1280×720 | [ask](screens/2-ask.jpg) | [burst](screens/2-burst.jpg) | [result](screens/2-result.jpg) | [setup](screens/2-setup.jpg) | [done](screens/2-done.jpg) |
| ko 1080×1920 | [ask](screens/3-ask.jpg) | [burst](screens/3-burst.jpg) | [result](screens/3-result.jpg) | [setup](screens/3-setup.jpg) | [done](screens/3-done.jpg) |
| en 320×568 | [ask](screens/5-ask.jpg) | [burst](screens/5-burst.jpg) | [result](screens/5-result.jpg) | [setup](screens/5-setup.jpg) | [done](screens/5-done.jpg) |
| en 390×844 | [ask](screens/6-ask.jpg) | [burst](screens/6-burst.jpg) | [result](screens/6-result.jpg) | [setup](screens/6-setup.jpg) | [done](screens/6-done.jpg) |
| en 1280×720 | [ask](screens/7-ask.jpg) | [burst](screens/7-burst.jpg) | [result](screens/7-result.jpg) | [setup](screens/7-setup.jpg) | [done](screens/7-done.jpg) |
| en 1080×1920 | [ask](screens/8-ask.jpg) | [burst](screens/8-burst.jpg) | [result](screens/8-result.jpg) | [setup](screens/8-setup.jpg) | [done](screens/8-done.jpg) |
| ja 320×568 | [ask](screens/10-ask.jpg) | [burst](screens/10-burst.jpg) | [result](screens/10-result.jpg) | [setup](screens/10-setup.jpg) | [done](screens/10-done.jpg) |
| ja 390×844 | [ask](screens/11-ask.jpg) | [burst](screens/11-burst.jpg) | [result](screens/11-result.jpg) | [setup](screens/11-setup.jpg) | [done](screens/11-done.jpg) |
| ja 1280×720 | [ask](screens/12-ask.jpg) | [burst](screens/12-burst.jpg) | [result](screens/12-result.jpg) | [setup](screens/12-setup.jpg) | [done](screens/12-done.jpg) |
| ja 1080×1920 | [ask](screens/13-ask.jpg) | [burst](screens/13-burst.jpg) | [result](screens/13-result.jpg) | [setup](screens/13-setup.jpg) | [done](screens/13-done.jpg) |
| zh-TW 320×568 | [ask](screens/15-ask.jpg) | [burst](screens/15-burst.jpg) | [result](screens/15-result.jpg) | [setup](screens/15-setup.jpg) | [done](screens/15-done.jpg) |
| zh-TW 390×844 | [ask](screens/16-ask.jpg) | [burst](screens/16-burst.jpg) | [result](screens/16-result.jpg) | [setup](screens/16-setup.jpg) | [done](screens/16-done.jpg) |
| zh-TW 1280×720 | [ask](screens/17-ask.jpg) | [burst](screens/17-burst.jpg) | [result](screens/17-result.jpg) | [setup](screens/17-setup.jpg) | [done](screens/17-done.jpg) |
| zh-TW 1080×1920 | [ask](screens/18-ask.jpg) | [burst](screens/18-burst.jpg) | [result](screens/18-result.jpg) | [setup](screens/18-setup.jpg) | [done](screens/18-done.jpg) |

## 同一件的變化

[原版 20 壓](press.mp3) · [原版 10 絞](mill.mp3) · [改版西瓜連壓 10 次](repeat.mp3) · [各次讀數](repeat.csv)

從每次 48 kHz 的原始左聲道中，以不重疊的 20 ms 視窗找最高均方根振幅。十次最大值為 16 位元滿刻度中的 5782–6437，峰值起點在 2.46–2.58 秒。從該點起 200 ms 過零次數為 109–161，十個數值都不同。這反映混音波形和時機有差異，不能推論每位觀眾都能分出十次。MP3 為方便試聽的單聲道版本。

## 長測方法

在遊戲網址加上 `?bench`，以有介面的 Chrome、ANGLE D3D11、GT 710、1280 × 720、預設配樂和機房聲、1 倍速進入三秒競猜。無人點選，直到第 200 次揭曉。統計包含倒數、破壞和換場。平均幀率取前 1800 秒，峰值幀率取碎片數等於 729 的幀往前一秒的 rAF 次數。每約十秒記一次堆積記憶體、幾何體、紋理及剛體數。

- [逐幀壓縮 CSV](frames.csv.gz) 每列從本次 rAF 到下次 rAF，epochMs 是起點。phase 從 -1 到 3 依序為等待或下降、接觸、抗力、臨界、釋放或揭曉。時間以毫秒計。physics、renderSubmit、spawn、reclaim、switch 分別是物理步進、繪製提交、碎片準備與啟用、釋放舊世界、換場。callback 為整體遊戲回呼，內含各分項。繪製提交時間不代表 GPU 完成時間。
- [主執行緒 GC](gc.csv) 從 Chrome 追蹤以頁面時鐘標記辨識執行緒，合併重疊的 V8 回收事件。[解碼](decode.csv) 量 decodeAudioData 呼叫到 Promise 結束，包含非同步等待。兩欄皆取與每幀的交集，不直接當成阻塞時間。頁面相對時間從 navigationStart 算起。
- [全機 CPU 與可用記憶體](cpu.csv) 約每 250 ms 讀 OS 各核心累計時間。[GPU](gpu.csv) 取 Windows 3D 引擎計數器，依啟動時測試瀏覽器的程序集合區分，其餘合計。逐幀對應所在採樣區段，沒有逐毫秒程序排程資料，時間重疊不能證明因果。
- [聲畫時序](sync.csv) 比較每題第一個釋放畫面的 WebGL 提交與對應 1.22 秒材質釋放音的 AudioBufferSourceNode.start 呼叫。[輸出與記憶體](memory.csv) 的 sampleCount 為兩聲道合計，AudioWorklet 逐樣本檢查壓縮器輸出，絕對值 ≥1 即記削波。未量喇叭與顯示器的實體延遲，也沒有對每個次要碰撞音做外部同步量測。

## GT 710 三次長測

每組 200 次揭曉，涵蓋全部 50 件。每次採用遊戲原本的隨機順序。前兩次是同一輪開發中的中間版本。沒有刪除慢幀或停用其他工作。原先 3fcc45a 的歷史紀錄為 17 次、最長花盆 699.9 ms，見 [上輪試玩](../../../crush-playtest.md)。

| 版本與摘要 | 30 分鐘平均 fps | 729 塊最低一秒 | >100 ms 間隔 | 最大間隔 ms | 最大回呼 ms |
|---|---:|---:|---:|---:|---:|
| [加入音色](trial/run.json) | 59.77 | 59 | [22](trial/slow.csv) | 333.4 | 137 |
| [背景準備](trial2/run.json) | 58.03 | 27 | [35](trial2/slow.csv) | 333.4 | 90.6 |
| [最後版](run.json) | 56.45 | 31 | [23](slow.csv) | 350.1 | 71.7 |

第一組有 6 次遊戲回呼本身超過 100 ms。第 2、138 題是甜甜圈換場，第 105 題影印紙堆換場及變形共 4 次。該版 switch 未計建立模型和網格取樣，無法從回呼差額判斷各自佔比。其餘 16 次原因未確定。第二組起把程序底聲、50 件幾何與射線取樣放到一次性的背景工作執行緒。每次使用模板副本，仍由當局決定角度、偏移、受力和結果。尚未預備完成時保留同步備援。switch 包括複製或即時建立模型，另列形變 deform、材質準備 voicePrep、快取數 cachedModels 和 [瀏覽器長任務](tasks.csv) 重疊時間。

第二組第 121 題魔術方塊在 729 塊峰值時最低一秒 27 幀，未達標。第 196 題影印紙堆有一幀形變 87.6 ms，另 34 次慢幀回呼不超過 3.5 ms。最後改用直接陣列計算法線，四種高密度模型和 Three.js 結果逐項相差小於 0.000001。一般模型只對實際繪出的子步更新網格，仍跑每一步物理、主角受力與觀測。最後組形變最大 26.9 ms。三組場景順序、系統負載有別，改善幅度無法完全歸因於單一修改。

最後組共 121023 幀，未觀察到頁面隱藏。前 30 分鐘內有 9 題達到 729 塊。JS heap 開頭與結尾各 18 筆約三分鐘平均 44.26、38.59 MB，未見持續上升。末筆幾何體 100、紋理 3。沒有量獨立顯存或全程序的實體佔用。run.json 的 origin 是頁面時間原點，start 為測試起點相對毫秒。兩者可對齊 GC、解碼、聲畫及系統時間軸。

**最後版 23 次慢幀仍未確定根因。** 最長第 80 題水梨 350.1 ms，當幀遊戲回呼 3.7 ms。全部慢幀的回呼介於 0.3–9.7 ms，解碼、材質準備、主執行緒 GC、長任務重疊皆為 0 ms。對應其他程序 3D 引擎讀值 82.79–102.76，為分程序引擎時間加總，可能超過 100，不能當作單一 GPU 的精確占用率。未取得呈現佇列或作業系統排程的直接證據，無法斷言其他程序造成，也不能證明新聲音完全不增加停頓。沒有重現花盆 699.9 ms，沒有把未知列為通過。

最後組 200 次釋放指令對照 200 次畫面提交，最大差 0.3 ms。瀏覽器回報的 baseLatency 和 outputLatency 分別為 10 和 40 ms，不能以提交差證明實際音畫差在 40 ms 內。雙聲道 48 kHz 分析 207978752 個樣本，約 2166.45 秒，絕對峰值 0.711 以下，削波 0 次。正式建置通過，31 個測試檔合計 285 項通過。

## 後續：實際呈現時間與聲音對齊

上面的 0.3 ms 只是兩個指令的時間差，不能證明聲畫同步。這次改用 Chrome 的 PipelineReporter 取得破裂幀的呈現完成時間，聲音則以 getOutputTimestamp 推算輸出時間，再加壓縮器 6 ms 前視。兩者放在同一時鐘上，正值代表聲音較晚。結果仍是瀏覽器回報與推算值，沒有用麥克風或光感測器量喇叭和螢幕。

兩輪都是 GT 710、有介面 Chrome、1280 × 720、各 200 題，每題都有配對。

| 版本 | 絕對差中位數 | 第 95 百分位 | 最大 | 超過 40 ms |
|---|---:|---:|---:|---:|
| [對齊前](output/av.csv) | 10.0 | 27.6 | 47.1 | 1（第 100 題海綿，畫面花 100 ms 才呈現） |
| [對齊後](aligned/av.csv) | 16.7 | 33.4 | 194.9 | 1（第 8 題汽水罐，畫面花 266.6 ms 才呈現） |

[對齊程式](../../../../src/crush/sync.ts) 把破裂聲延後最多 20 ms，瞄準畫面時間後約 66.7 ms。**典型誤差因此變大**，換來能容忍約 100 ms 的呈現延遲。以對齊前那 200 題回推，最大差由 47.1 降到 35.8 ms，超標由 1 變 0。這是回推，不是重跑。實測第 8 題發生在連續呈現停頓中，聲音排定時無法預知，延後 20 ms 也救不回。因此「最大不超過 40 ms」是 **199/200，未通過**。

| 版本 | 前 30 分鐘平均 fps | 729 塊最低一秒 | >100 ms 間隔 | 最長 ms | 遊戲回呼 >100 ms | 削波 |
|---|---:|---:|---:|---:|---:|---:|
| 對齊前 | 58.32 | 37 | 38 | 349.9 | 0 | 0 |
| 對齊後 | 59.62 | 56 | 30 | 683.3 | 0 | 0 |

兩輪系統負載不同，fps 差異不能歸功於這次修改。對齊後每 3 分鐘的 JS heap 低點，除最後不足 3 分鐘的一段外都在 36–41 MB，沒有持續上升。

### 慢幀卡在哪裡

逐筆結果見 [對齊前](output/slow-present.csv)、[對齊後](aligned/slow-present.csv)。68 次慢幀中有 63 次，停頓開始前已送出的畫面一直等到停頓結束前後才呈現。期間遊戲回呼最多 44.4 ms，所以卡住的位置是畫面送出後的合成與 GPU 呈現階段。其餘 5 次（第 100、135 題）落在追蹤分段重啟處，沒有管線資料，原因未明。

對齊後的 30 次全部集中在開始後 75–87 秒（第 7、8 題），第 9 題起到約 36 分鐘結束為 0 次。那段時間其他程序 3D 讀值中位數 54.5，平時 16.7；測試瀏覽器自己只有 1.0，平時 13.3。對齊前則是 88.8 對 86.4，幾乎沒有差別。因此**能確認卡在呈現階段，不能確認是誰佔住**，也不能說遊戲送出的繪圖工作完全無關。第 8 題另有 3 幀形變 40–43 ms，低於 100 ms，但仍可改善。

先前三輪沒有錄管線資料，那 23 次仍維持原因未明。286 項測試與正式建置通過。
