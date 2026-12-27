# 眠星島 ASMR 沙盒的影片與素材紀錄

整理日期為 2026-12-27。下列影片只用於研究常見題材、收音距離與節奏。專案沒有擷取、嵌入或重新發布影片的畫面及音軌。影片著作權歸各原作者，列出連結不代表取得素材授權。

## 原始影片

| 影片原名與原始連結 | 頻道 | 發布日期 | 影片 ID | 設計參考 |
| --- | --- | --- | --- | --- |
| [［MEGA ASMR］ Top 100 Triggers For Instant Sleep (No Talking)](https://www.youtube.com/watch?v=XLtxjO4TAS0) | Jojo's ASMR | 2022-06-29 | XLtxjO4TAS0 | 多種觸發音連續切換、敲擊、口腔音、刷拭與無人聲聆聽 |
| [ASMR Cat Pampering 😽 (purring, brushing, soft whispers)](https://www.youtube.com/watch?v=UURkxpmIsc4) | Jocie B ASMR | 2020-02-14 | UURkxpmIsc4 | 呼嚕、梳毛、撫摸與耳語的遠近層次 |

第二部影片的說明欄提供以下章節，便於開發者回看。

- [01:25 梳子敲擊和零食包裝](https://www.youtube.com/watch?v=UURkxpmIsc4&t=85s)
- [05:02 指尖劃過貓毛](https://www.youtube.com/watch?v=UURkxpmIsc4&t=302s)
- [09:06 靠近麥克風](https://www.youtube.com/watch?v=UURkxpmIsc4&t=546s)
- [12:15 近距離撫摸](https://www.youtube.com/watch?v=UURkxpmIsc4&t=735s)

## 相關閱讀

- [YouTube 官方談 ASMR 社群](https://blog.youtube/culture-and-trends/international-asmr-day-2023/)
- [YouTube 官方談史萊姆、動力沙與解壓內容](https://blog.youtube/culture-and-trends/youtube-oddly-satisfying-asmr-videos/)
- [ASMR University 的觸發因素介紹](https://asmruniversity.com/about-asmr/what-is-asmr/)
- [Barratt 與 Davis 於 2015 年發表的問卷研究](https://pmc.ncbi.nlm.nih.gov/articles/PMC4380153/)，受訪者偏好不等於全平台觀看排行。

## 實際遊戲素材

- 131 個 MP3 底音由 OpenAI Sound 生成，經 FFmpeg 響度處理。聲音類型可從 games/asmr/audio.js 的 sampleKey 對照。141 種預設由底音與即時合成疊加，沒有 141 段獨立實錄。
- 語音採用裝置可用的本地中文語音，無對應語音時僅播放氣聲。語音合成器的音量及聲像不受 Web Audio 完整控制。
- 背景與入口封面採用本專案生成的 OpenAI 圖像。球體、軌道、星塵與動態光澤由 Three.js 繪製。

## 141 種預設對照

| 編號 | 分類 | 名稱 | 主底音 |
| --- | --- | --- | --- |
| 1 | 動物 | 貓咪呼嚕 | purr.mp3 |
| 2 | 動物 | 貓咪踩奶 | fx0.mp3 |
| 3 | 動物 | 撫摸貓毛 | fur.mp3 |
| 4 | 動物 | 貓咪舔毛 | lick.mp3 |
| 5 | 動物 | 貓咪吃飼料 | eat.mp3 |
| 6 | 動物 | 貓咪喝水 | catdrink.mp3 |
| 7 | 動物 | 熟睡呼吸 | cat-sleep.mp3 |
| 8 | 動物 | 寵物梳毛 | pet-brush.mp3 |
| 9 | 動物 | 狗狗啃食 | fx2.mp3 |
| 10 | 動物 | 兔子吃菜 | fx3.mp3 |
| 11 | 動物 | 抓下巴 | fx1.mp3 |
| 12 | 動物 | 摸頭 | head-pats.mp3 |
| 13 | 動物 | 捏肉球 | paw-pad.mp3 |
| 14 | 動物 | 摸耳朵 | ear-strokes.mp3 |
| 15 | 動物 | 餵肉泥 | fx4.mp3 |
| 16 | 動物 | 逗貓棒 | fx5.mp3 |
| 17 | 動物 | 貓抓板 | fx6.mp3 |
| 18 | 自然 | 雨幕 | rain.mp3 |
| 19 | 自然 | 窗邊雨滴 | fx7.mp3 |
| 20 | 自然 | 海浪 | wave.mp3 |
| 21 | 自然 | 溪流 | stream.mp3 |
| 22 | 自然 | 壁爐 | fire.mp3 |
| 23 | 自然 | 葉間風 | leaves.mp3 |
| 24 | 自然 | 夜蟲 | crickets.mp3 |
| 25 | 自然 | 咖啡廳 | cafe.mp3 |
| 26 | 自然 | 電風扇 | fan.mp3 |
| 27 | 自然 | 空調 | fx8.mp3 |
| 28 | 自然 | 雨天房間 | indoor-rain.mp3 |
| 29 | 耳語 | 貼耳耳語 | breath.mp3 |
| 30 | 耳語 | 輕聲細語 | breath.mp3 |
| 31 | 耳語 | 朦朧耳語 | breath.mp3 |
| 32 | 耳語 | 左右耳語 | breath.mp3 |
| 33 | 耳語 | 重複單字 | breath.mp3 |
| 34 | 耳語 | 溫柔鼓勵 | breath.mp3 |
| 35 | 耳語 | 睡前故事 | breath.mp3 |
| 36 | 耳語 | 倒數助眠 | breath.mp3 |
| 37 | 口腔 | 舌頭彈響 | fx9.mp3 |
| 38 | 口腔 | 嘴唇輕碰 | mouth.mp3 |
| 39 | 口腔 | 啵啵聲 | lip-pops.mp3 |
| 40 | 口腔 | 輕吹氣 | fx10.mp3 |
| 41 | 口腔 | 呼吸 | breath.mp3 |
| 42 | 口腔 | 口腔氣泡 | mouth-bubbles.mp3 |
| 43 | 口腔 | 吞嚥 | fx11.mp3 |
| 44 | 耳浴 | 棉花棒 | fx12.mp3 |
| 45 | 耳浴 | 竹耳勺 | fx13.mp3 |
| 46 | 耳浴 | 羽毛掃耳 | fx14.mp3 |
| 47 | 耳浴 | 絨毛耳搔 | fx15.mp3 |
| 48 | 耳浴 | 耳朵按摩 | fx16.mp3 |
| 49 | 耳浴 | 泡沫清潔 | soap.mp3 |
| 50 | 耳浴 | 左右掏耳 | ear-pick.mp3 |
| 51 | 按摩 | 頭皮按摩 | fx17.mp3 |
| 52 | 按摩 | 指甲抓頭 | fx18.mp3 |
| 53 | 按摩 | 臉部按摩 | massage.mp3 |
| 54 | 按摩 | 精油按摩 | fx19.mp3 |
| 55 | 按摩 | 肩頸按摩 | shoulders.mp3 |
| 56 | 按摩 | 輕拍皮膚 | fx20.mp3 |
| 57 | 按摩 | 手掌摩擦 | hand-rub.mp3 |
| 58 | 美容 | 梳頭髮 | hair-comb.mp3 |
| 59 | 美容 | 剪刀 | scissors.mp3 |
| 60 | 美容 | 洗頭起泡 | shampoo.mp3 |
| 61 | 美容 | 吹風機 | fx21.mp3 |
| 62 | 美容 | 化妝刷 | fx22.mp3 |
| 63 | 美容 | 噴霧瓶 | spray.mp3 |
| 64 | 美容 | 塗乳液 | fx23.mp3 |
| 65 | 美容 | 修眉 | fx24.mp3 |
| 66 | 敲擊 | 玻璃 | glass.mp3 |
| 67 | 敲擊 | 木頭 | wood.mp3 |
| 68 | 敲擊 | 塑膠 | fx25.mp3 |
| 69 | 敲擊 | 金屬 | metal.mp3 |
| 70 | 敲擊 | 手機螢幕 | fx26.mp3 |
| 71 | 敲擊 | 空心容器 | fx27.mp3 |
| 72 | 敲擊 | 快速敲打 | fx28.mp3 |
| 73 | 敲擊 | 緩慢敲打 | fx29.mp3 |
| 74 | 刷拭 | 刷麥克風 | fx30.mp3 |
| 75 | 刷拭 | 羽毛輕掃 | feather.mp3 |
| 76 | 刷拭 | 毛刷 | brush.mp3 |
| 77 | 刷拭 | 刮木頭 | fx31.mp3 |
| 78 | 刷拭 | 毛巾 | fx32.mp3 |
| 79 | 刷拭 | 毛毯 | fx33.mp3 |
| 80 | 刷拭 | 絨毛 | plush.mp3 |
| 81 | 刷拭 | 海綿 | fx34.mp3 |
| 82 | 包裝 | 塑膠袋 | paper.mp3 |
| 83 | 包裝 | 糖果紙 | fx35.mp3 |
| 84 | 包裝 | 氣泡紙 | pop.mp3 |
| 85 | 包裝 | 撕膠帶 | tape.mp3 |
| 86 | 包裝 | 翻書 | page.mp3 |
| 87 | 包裝 | 撕紙 | fx36.mp3 |
| 88 | 包裝 | 拆包裹 | fx37.mp3 |
| 89 | 包裝 | 鋁箔紙 | foil.mp3 |
| 90 | 吃播 | 炸雞 | fx38.mp3 |
| 91 | 吃播 | 咬冰塊 | ice.mp3 |
| 92 | 吃播 | 糖葫蘆 | fx39.mp3 |
| 93 | 吃播 | 蜂巢蜜 | fx40.mp3 |
| 94 | 吃播 | 果凍 | fx41.mp3 |
| 95 | 吃播 | 咬水果 | fx42.mp3 |
| 96 | 吃播 | 吸麵 | fx43.mp3 |
| 97 | 吃播 | 碳酸氣泡 | soda.mp3 |
| 98 | 解壓 | 史萊姆 | slime.mp3 |
| 99 | 解壓 | 動力沙 | sand.mp3 |
| 100 | 解壓 | 切肥皂 | fx44.mp3 |
| 101 | 解壓 | 泡泡玩具 | fx45.mp3 |
| 102 | 解壓 | 壓粉筆 | fx46.mp3 |
| 103 | 解壓 | 擠海綿 | sponge.mp3 |
| 104 | 解壓 | 揉泡沫 | foam-knead.mp3 |
| 105 | 解壓 | 黏土 | fx47.mp3 |
| 106 | 水聲 | 水滴 | fx48.mp3 |
| 107 | 水聲 | 倒水 | water.mp3 |
| 108 | 水聲 | 水瓶晃動 | bottle.mp3 |
| 109 | 水聲 | 水中氣泡 | fx49.mp3 |
| 110 | 水聲 | 攪拌 | fx50.mp3 |
| 111 | 水聲 | 噴水 | fountain.mp3 |
| 112 | 水聲 | 泡澡 | fx51.mp3 |
| 113 | 水聲 | 洗手起泡 | fx52.mp3 |
| 114 | 情境 | 理髮師 | fx53.mp3 |
| 115 | 情境 | 美容師 | fx54.mp3 |
| 116 | 情境 | 耳鼻喉檢查 | ear-exam.mp3 |
| 117 | 情境 | 眼科檢查 | fx55.mp3 |
| 118 | 情境 | 腦神經檢查 | reflex.mp3 |
| 119 | 情境 | SPA | fx56.mp3 |
| 120 | 情境 | 戀人陪伴 | breath.mp3 |
| 121 | 情境 | 哄睡 | breath.mp3 |
| 122 | 情境 | 咖啡廳店員 | barista.mp3 |
| 123 | 情境 | 寵物美容 | fx57.mp3 |
| 124 | 視覺 | 手指流光 | fx58.mp3 |
| 125 | 視覺 | 手掌遠近 | palm-air.mp3 |
| 126 | 視覺 | 撫摸鏡頭 | lens-cloth.mp3 |
| 127 | 視覺 | 拔除負能量 | pluck-air.mp3 |
| 128 | 視覺 | 手電筒 | fx59.mp3 |
| 129 | 視覺 | 畫筆掃鏡 | fx60.mp3 |
| 130 | 視覺 | 慢速律動 | slow-pulse.mp3 |
| 131 | 視覺 | 對稱排列 | fx61.mp3 |
| 132 | 日常 | 機械鍵盤 | keys.mp3 |
| 133 | 日常 | 滑鼠點擊 | click.mp3 |
| 134 | 日常 | 鉛筆寫字 | pencil.mp3 |
| 135 | 日常 | 鋼筆書寫 | fx62.mp3 |
| 136 | 日常 | 畫畫上色 | watercolor.mp3 |
| 137 | 日常 | 清潔桌面 | fx63.mp3 |
| 138 | 日常 | 整理物品 | fx64.mp3 |
| 139 | 日常 | 修復舊物 | fx65.mp3 |
| 140 | 日常 | 烹飪備料 | knife.mp3 |
| 141 | 日常 | 手工製作 | craft-snips.mp3 |

## 開場美術更新

第 1 號貓咪呼嚕使用 OpenAI imagegen 為本專案生成的極光湖畔觀星台，另以該橫圖為參考生成手機直圖。經 FFmpeg 編為 WebP，橫版存於 games/asmr/paintings/1.webp（1672 × 941），直版存於 games/asmr/purr-tall.webp（941 × 1672）。重建圖集的腳本會略過第 1 號，以免覆蓋專屬原畫。聲音庫縮圖沿用橫版構圖。

## 雨窗美術更新

第 19 號窗邊雨滴採用 OpenAI imagegen 為遊戲生成的藍調運河鐘樓原畫。由 FFmpeg 輸出 games/asmr/paintings/19.webp，1672 × 941，303,356 位元組。動態霧氣和水珠由遊戲另行繪製。

## 第二十三輪專屬音效

以 OpenAI Sound 另製八段各 10 秒的無語音音效，分配給捏肉球、雨天房間、梳頭髮、羽毛輕掃、擠海綿、手掌遠近、畫畫上色及手工製作。遊戲使用轉檔後的 MP3。手掌遠近原檔訊號很輕，採固定增益調整，處理後量得 −33.37 LUFS。捏肉球按壓取樣從九個短音起點選擇，連續觸發時避開上一個起點。這些音效為生成素材，並非影片擷取或現場實錄。

## 水晶鍵敲擊片段

跟敲挑戰的單次敲擊由上表 066–073 的原有 MP3 擷取播放區段，每個音檔三段。各段起音時間、預留時間及長度見 [attacks.js](../games/asmr/attacks.js)。沒有新增外部影片音軌。

無 Web Audio 的播放器使用 [taps](../games/asmr/taps/) 中 24 個單聲道 WAV，共 165,216 位元組。可在專案根目錄以 node scripts/asmr-native-taps.mjs 搭配 FFmpeg，從上述八個原有 MP3 重建，使用相同的起音位置和增益上限並淡出尾端。

## 互動場景高解析度原畫

以下四張以 OpenAI imagegen 為本專案個別生成，FFmpeg 編碼為 1672 × 941 WebP。保留舊圖，遊戲及聲音庫縮圖優先選用檔名帶 -hd 的版本。

| 聲音 | 場景 |
| --- | --- |
| 013 捏肉球 | [月牙上的睡貓](../games/asmr/paintings/13-hd.webp) |
| 066 玻璃 | [玻璃蜂鳥溫室](../games/asmr/paintings/66-hd.webp) |
| 084 氣泡紙 | [泡泡城堡](../games/asmr/paintings/84-hd.webp) |
| 099 動力沙 | [沙漠星辰拱門](../games/asmr/paintings/99-hd.webp) |

## 自然聲高解析度原畫

以下插畫由 OpenAI imagegen 為本專案個別生成，以 FFmpeg 編為 1672 × 941 WebP。019 沿用原有運河插畫。

- [018 山城雨幕](../games/asmr/paintings/18-hd.webp)
- [020 夕陽燈塔](../games/asmr/paintings/20-hd.webp)
- [021 林間溪橋](../games/asmr/paintings/21-hd.webp)
- [022 鳳凰壁爐](../games/asmr/paintings/22-hd.webp)
- [023 楓橋紙鶴](../games/asmr/paintings/23-hd.webp)
- [024 夏夜螢光](../games/asmr/paintings/24-hd.webp)
- [025 鐘樓咖啡廳](../games/asmr/paintings/25-hd.webp)
- [026 湖畔風扇](../games/asmr/paintings/26-hd.webp)
- [027 極光溫室](../games/asmr/paintings/27-hd.webp)
- [028 雨夜閣樓](../games/asmr/paintings/28-hd.webp)

## 動物聲高解析度原畫

以下 15 張以 OpenAI imagegen 為本專案獨立生成，經 FFmpeg 編為 1672 × 941 WebP。001 和 013 沿用先前的專屬圖。

- [002 雪村織坊](../games/asmr/paintings/2-hd.webp)
- [003 藤花白貓](../games/asmr/paintings/3-hd.webp)
- [004 月夜黑貓](../games/asmr/paintings/4-hd.webp)
- [005 晨光廚房](../games/asmr/paintings/5-hd.webp)
- [006 宮苑飲泉](../games/asmr/paintings/6-hd.webp)
- [007 樹洞眠狐](../games/asmr/paintings/7-hd.webp)
- [008 泡沫梳毛室](../games/asmr/paintings/8-hd.webp)
- [009 林間幼犬](../games/asmr/paintings/9-hd.webp)
- [010 露珠菜園](../games/asmr/paintings/10-hd.webp)
- [011 羽毛陽台](../games/asmr/paintings/11-hd.webp)
- [012 楓葉柴犬](../games/asmr/paintings/12-hd.webp)
- [014 沙漠耳廓狐](../games/asmr/paintings/14-hd.webp)
- [015 海港點心](../games/asmr/paintings/15-hd.webp)
- [016 星台逗貓棒](../games/asmr/paintings/16-hd.webp)
- [017 樹屋貓抓柱](../games/asmr/paintings/17-hd.webp)

## 耳語與口腔音插畫 029–043

使用 imagegen 逐張生成並轉為 WebP。未使用影片截圖。

- [029 螺貝低語](../games/asmr/paintings/29-hd.webp)
- [030 晨光羽筆](../games/asmr/paintings/30-hd.webp)
- [031 霧湖燈舟](../games/asmr/paintings/31-hd.webp)
- [032 雙色聽筒](../games/asmr/paintings/32-hd.webp)
- [033 紙鳥迴廊](../games/asmr/paintings/33-hd.webp)
- [034 石階之花](../games/asmr/paintings/34-hd.webp)
- [035 城堡故事書](../games/asmr/paintings/35-hd.webp)
- [036 星河沙漏](../games/asmr/paintings/36-hd.webp)
- [037 發條甲蟲](../games/asmr/paintings/37-hd.webp)
- [038 玉蘭雙瓣](../games/asmr/paintings/38-hd.webp)
- [039 泡泡港](../games/asmr/paintings/39-hd.webp)
- [040 蒲公英種子](../games/asmr/paintings/40-hd.webp)
- [041 雪林熱茶](../games/asmr/paintings/41-hd.webp)
- [042 海底神殿](../games/asmr/paintings/42-hd.webp)
- [043 泉水銀杯](../games/asmr/paintings/43-hd.webp)

## 耳浴插畫 044–050

使用 imagegen 逐張生成，轉為 WebP。未使用影片截圖。

- [044 雲上棉田](../games/asmr/paintings/44-hd.webp)
- [045 竹林石燈](../games/asmr/paintings/45-hd.webp)
- [046 海宮孔雀羽](../games/asmr/paintings/46-hd.webp)
- [047 絨花暖房](../games/asmr/paintings/47-hd.webp)
- [048 粉晶溫泉](../games/asmr/paintings/48-hd.webp)
- [049 貝殼泡沫泉](../games/asmr/paintings/49-hd.webp)
- [050 日月雙塔](../games/asmr/paintings/50-hd.webp)

## 按摩插畫 051–057

使用 imagegen 逐張生成並轉為 WebP，縮圖取上方中央的工具特寫。未使用影片截圖。

- [051 樹冠按摩梳](../games/asmr/paintings/51-hd.webp)
- [052 極光星痕](../games/asmr/paintings/52-hd.webp)
- [053 玉蘭水庭](../games/asmr/paintings/53-hd.webp)
- [054 薰衣草精油](../games/asmr/paintings/54-hd.webp)
- [055 紅楓熱石](../games/asmr/paintings/55-hd.webp)
- [056 蓮花粉撲](../games/asmr/paintings/56-hd.webp)
- [057 雪夜手爐](../games/asmr/paintings/57-hd.webp)

## 美容插畫 058–065

使用 imagegen 逐張生成並轉為 WebP，聲音庫縮圖取上方中央特寫。未使用影片截圖。

- [058 櫻庭琥珀梳](../games/asmr/paintings/58-hd.webp)
- [059 鐘城銀剪](../games/asmr/paintings/59-hd.webp)
- [060 珊瑚泡沫](../games/asmr/paintings/60-hd.webp)
- [061 雲海飛艇](../games/asmr/paintings/61-hd.webp)
- [062 歌劇院妝台](../games/asmr/paintings/62-hd.webp)
- [063 蘭花霧室](../games/asmr/paintings/63-hd.webp)
- [064 睡蓮乳霜](../games/asmr/paintings/64-hd.webp)
- [065 星空眉夾](../games/asmr/paintings/65-hd.webp)

## 敲擊插畫 067–073

使用 imagegen 逐張生成並轉為 WebP，聲音庫縮圖取上方中央特寫。未使用影片截圖。

- [067 森林年輪](../games/asmr/paintings/67-hd.webp)
- [068 糖彩方塊](../games/asmr/paintings/68-hd.webp)
- [069 月夜鍛造](../games/asmr/paintings/69-hd.webp)
- [070 霓虹觸控](../games/asmr/paintings/70-hd.webp)
- [071 峽谷陶罐](../games/asmr/paintings/71-hd.webp)
- [072 秋林啄木鳥](../games/asmr/paintings/72-hd.webp)
- [073 星鐘書房](../games/asmr/paintings/73-hd.webp)

## 刷拭插畫 074–081

使用 imagegen 逐張生成並轉為 WebP，未使用影片截圖。

- [074 藍幕麥克風](../games/asmr/paintings/74-hd.webp)
- [075 銀羽鏡湖](../games/asmr/paintings/75-hd.webp)
- [076 金粉畫室](../games/asmr/paintings/76-hd.webp)
- [077 帆港木刨](../games/asmr/paintings/77-hd.webp)
- [078 瀑布毛巾](../games/asmr/paintings/78-hd.webp)
- [079 極光星毯](../games/asmr/paintings/79-hd.webp)
- [080 柔絨花谷](../games/asmr/paintings/80-hd.webp)
- [081 海底海綿](../games/asmr/paintings/81-hd.webp)

## 包裝插畫 082–083、085–089

使用 imagegen 逐張生成並轉為 WebP，未使用影片截圖。084 沿用既有高解析度氣泡紙場景。

- [082 晨光市集](../games/asmr/paintings/82-hd.webp)
- [083 寶石糖坊](../games/asmr/paintings/83-hd.webp)
- [085 琥珀膠帶](../games/asmr/paintings/85-hd.webp)
- [086 浮空藏書](../games/asmr/paintings/86-hd.webp)
- [087 裂紙山谷](../games/asmr/paintings/87-hd.webp)
- [088 雪山郵局](../games/asmr/paintings/88-hd.webp)
- [089 極光銀箔](../games/asmr/paintings/89-hd.webp)

## 吃播插畫 090–097

使用 imagegen 逐張生成並轉為 WebP，未使用影片截圖。

- [090 山屋炸雞](../games/asmr/paintings/90-hd.webp)
- [091 月宮碎冰](../games/asmr/paintings/91-hd.webp)
- [092 花燈糖葫蘆](../games/asmr/paintings/92-hd.webp)
- [093 金色蜂谷](../games/asmr/paintings/93-hd.webp)
- [094 玻璃花房果凍](../games/asmr/paintings/94-hd.webp)
- [095 晨光蘋果](../games/asmr/paintings/95-hd.webp)
- [096 雪夜麵館](../games/asmr/paintings/96-hd.webp)
- [097 海畔氣泡水](../games/asmr/paintings/97-hd.webp)

## 解壓場景新增插畫

使用 imagegen 逐張生成，轉為 1672 × 941 WebP。動力沙沿用原有高清圖。

- [098 月光史萊姆](../games/asmr/paintings/98-hd.webp)
- [100 雲上玫瑰皂](../games/asmr/paintings/100-hd.webp)
- [101 彩虹泡泡熱氣球](../games/asmr/paintings/101-hd.webp)
- [102 星圖粉筆](../games/asmr/paintings/102-hd.webp)
- [103 珊瑚洞海綿](../games/asmr/paintings/103-hd.webp)
- [104 泡沫天鵝湖](../games/asmr/paintings/104-hd.webp)
- [105 林間陶坊](../games/asmr/paintings/105-hd.webp)

## 水聲場景插畫 106–113

八張插畫以 imagegen 逐張生成，轉為 1672 × 941 WebP。

- [106 月下荷露](../games/asmr/paintings/106-hd.webp)
- [107 梯田瓷壺](../games/asmr/paintings/107-hd.webp)
- [108 瓶中帆船](../games/asmr/paintings/108-hd.webp)
- [109 深海氣泡](../games/asmr/paintings/109-hd.webp)
- [110 秋山蜜茶](../games/asmr/paintings/110-hd.webp)
- [111 海豚噴泉](../games/asmr/paintings/111-hd.webp)
- [112 雪山露天湯](../games/asmr/paintings/112-hd.webp)
- [113 橙花洗手台](../games/asmr/paintings/113-hd.webp)

## 情境插畫 114–123

使用 imagegen 逐張生成並轉為 1672 × 941 WebP。

- [114 飛艇理髮店](../games/asmr/paintings/114-hd.webp)
- [115 珊瑚美容室](../games/asmr/paintings/115-hd.webp)
- [116 森林耳鏡](../games/asmr/paintings/116-hd.webp)
- [117 星光驗光台](../games/asmr/paintings/117-hd.webp)
- [118 極光神經星圖](../games/asmr/paintings/118-hd.webp)
- [119 竹林熱石](../games/asmr/paintings/119-hd.webp)
- [120 雙天鵝湖](../games/asmr/paintings/120-hd.webp)
- [121 弦月眠貓](../games/asmr/paintings/121-hd.webp)
- [122 雨夜咖啡館](../games/asmr/paintings/122-hd.webp)
- [123 花房幼犬](../games/asmr/paintings/123-hd.webp)

## 視覺與日常插畫 124–141

使用 imagegen 逐張生成並轉為 1672 × 941 WebP。另有 [狐狸刺繡直幅](../games/asmr/fox-tall.webp) 941 × 1672。

- [124 雪灣流星](../games/asmr/paintings/124-hd.webp)
- [125 琥珀手掌](../games/asmr/paintings/125-hd.webp)
- [126 羽毛鏡頭](../games/asmr/paintings/126-hd.webp)
- [127 紫晶化蝶](../games/asmr/paintings/127-hd.webp)
- [128 夜林手電筒](../games/asmr/paintings/128-hd.webp)
- [129 彩墨池](../games/asmr/paintings/129-hd.webp)
- [130 星空鐘擺](../games/asmr/paintings/130-hd.webp)
- [131 雙紙鶴](../games/asmr/paintings/131-hd.webp)
- [132 雨城鍵盤](../games/asmr/paintings/132-hd.webp)
- [133 太空滑鼠](../games/asmr/paintings/133-hd.webp)
- [134 學院鉛筆](../games/asmr/paintings/134-hd.webp)
- [135 燭光鋼筆](../games/asmr/paintings/135-hd.webp)
- [136 向日葵調色盤](../games/asmr/paintings/136-hd.webp)
- [137 樹屋清潔布](../games/asmr/paintings/137-hd.webp)
- [138 彩線收納櫃](../games/asmr/paintings/138-hd.webp)
- [139 金繼瓷碗](../games/asmr/paintings/139-hd.webp)
- [140 夕陽番茄](../games/asmr/paintings/140-hd.webp)
- [141 狐狸刺繡](../games/asmr/paintings/141-hd.webp)

## 133 滑鼠滾輪短音

[wheel.mp3](../games/asmr/wheel.mp3) 為 Sound 生成的專用滑鼠滾輪棘齒音效。原始 5 秒，擷取前 3.6 秒轉為單聲道 MP3，取樣位置 0.36、1.86、3.42 秒，每段 76 毫秒。這是額外互動音效，原本的 click.mp3 仍用於左右鍵及背景。

## 六組獨立底音

008 寵物梳毛、055 肩頸按摩、057 手掌摩擦、060 洗頭起泡、104 揉泡沫及 122 咖啡廳店員使用 OpenAI Sound 分別生成的八秒擬音。經 FFmpeg 38 Hz 高通、響度處理及 160 kbps MP3 編碼。咖啡廳店員以杯盤碰撞為主，無店員台詞。對照檔名見上表。

## 非語音場景獨立底音

007、012、014、039、042、050、080、111、116、118、126、127、130 使用 OpenAI Sound 生成八秒擬音，經 FFmpeg 高通、響度處理及 160 kbps 編碼。080 絨毛剪至 5.4 秒並淡出，移除末段碰撞。050 左右掏耳另做交替聲向。逐項檔名見上表。十個語音預設仍共用呼吸底音，裝置朗讀或本機錄音另行疊加。

## 原生播放備援短音

執行 `node scripts/asmr-native-taps.mjs` 以 FFmpeg 解碼專案內已列出的 Sound 音檔，依 `games/asmr/attacks.js` 的位置、音量和淡入淡出輸出 24 kHz 單聲道 WAV 至 `games/asmr/taps/`。共 88 段，含敲擊 24、鍵盤 4、滑鼠按鍵 4、滾輪 3、吃播 32、捏肉球 9 和史萊姆 12。這些短音沿用各自的 MP3 來源，不另計聲景數。
