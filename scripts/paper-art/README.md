# 紙雕場景製作

畫面以 1440 × 810 繪製。程式先印製紙張和剪影，再由遠到近組合地面、樹叢、建物與前景。各遊戲都有獨立配色、地貌與物件位置。24 張背景支援 20 款遊戲和 4 個分支場景。瀏覽器使用本機 WebP 紙片，在底邊旋起，投影跟著印刷輪廓。減少動態模式直接呈現展開狀態，紙聲預設關閉。

## 來源

使用 [Shikhar 的 Papercraft 0.8.1](https://github.com/xikhar/papercraft/tree/d47993ebd53cb26e9ea9ad8af4a145ef8bfe033b) 的 paperkit-2d、countryside 中的植物、動物與建築程序，以及 paper-sound.js。保留 [MIT 授權](../../public/paper/LICENSE.txt)。場景構圖、主要故事物件與色盤由本專案程式生成。未將原作者的遊戲畫面當成背景。封面是瀏覽器實際渲染的靜止畫面。

## 重製素材

一般執行與建置直接讀取已產生的素材。要修改美術時，準備 Python Playwright、系統 Chromium 與上述版本的 papercraft 原始碼。在專案根目錄執行以下指令。

```sh
python scripts/paper-art/bake.py /path/to/papercraft
npm run dev -- --host 127.0.0.1 --port 7412
```

另開終端執行 `python scripts/paper-art/covers.py`。可在後面列出要重製的英文識別碼，例如 `bedtime adventure`。封面尺寸為 960 × 540。網址可用 ART_URL 環境變數設定。

修改場景後用 `scripts/paper-check.py` 和 `scripts/paper-fallback.py` 檢查互動。請確認窄螢幕的按鈕仍可觸控、前景不遮住操作目標、紙片都有接觸陰影、舊存檔的圖層代號仍能顯示。
