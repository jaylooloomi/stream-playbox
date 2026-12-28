# 直播參數一覽

把參數加在遊戲網址後面，第一個用 `?`，之後用 `&` 連接。網址開頭都是 https://jaylooloomi.github.io/vtuber-playbox/

| 遊戲 | 參數 | 作用 |
|---|---|---|
| 暮森棋譚 `games/duskwood/` | `clean=1` | 自動循環的無介面棋局，按 H 切換介面 |
| | `mode=sandbox` | 沙盒。到「玩法」輸入 Twitch 頻道並連線，前兩輪用 `!blue` 或 `!red` 投票 |
| | `mode=solo` / `mode=quest` / `mode=duel` | 單人探索、三境遠征、同機雙人 |
| 無限切水果 `games/fruit-slice/` | `ui=0` | 隱藏介面 |
| | `seed=數字` | 重現同一串隨機 |
| 貓貓存錢屋 `games/cat-bank/` | `clean=1` | 隱藏介面 |
| | `seed=數字` | 重現同一串演出 |
| | `music=sneaky\|bossa\|lofi\|maneki\|toybox\|off` | 指定音樂 |
| | `house=cottage\|castle\|mushroom\|cat` | 固定房子 |
| | `color=lime\|pink\|sky\|grape\|tangerine\|cherry\|mint\|midnight` | 固定顏色 |
| 木軌彈珠沙盒 `games/marble-loop/` | `clean=1` | 隱藏介面 |
| | `balls=1–14`、`random=0–100`、`seed=數字` | 彈珠數、亂度、重現同一場 |
| | `race=1`、`laps=2\|3`、`auto=1` | 直接報名、圈數、自動連續開賽 |
| | `twitch=頻道` | 觀眾用 `!join` 報名、`!boost` 或 `!推` 加速（匿名唯讀） |
| | `lang=zh-TW\|en\|ja\|ko` | 介面語言 |
| | `music=workshop\|midnight\|musicbox\|bossa\|caper\|off` | 指定音樂 |
| | `ambience=birds\|rain\|night\|cafe\|fire\|off` | 指定環境音 |
| 疊環大師 `games/ring-sort/` | `auto=1`、`ui=0`、`speed=2` | 自動過關、隱藏介面、加速 |
| | `chat=頻道` | Twitch 聊天室投票 |
| | `daily=1` | 每日挑戰 |
| | `music=lofi\|workshop\|forest\|theatre\|morning\|scene\|none` | 指定音樂 |
| 糖砂書房 `games/sugar-sand/` | `mode=guess`、`clean=1` | 搶答模式、全景畫面 |
| 垃圾車等等我 `games/stair-drop/` | `demo=1` | 自動遊玩 |
| 陀螺擂台 `games/spin-arena/` | `demo=1` | 自動對戰展示 |
| | `speed=1–16` | 展示模式加速 |
| | `items=0`、`seed=數字` | 關閉道具、指定亂數 |
| | `lang=zh-TW\|en\|ja\|ko` | 介面語言 |
| | `p1name`、`p1img`、`p2name`、`p2img` | 指定雙方名字與小頭貼（圖片只接受 https） |

## 切水果快捷鍵

`C` 每日平分挑戰、`B` 圖鑑、`N` 換音樂、空白鍵下一顆、`H` 隱藏介面。

## 舊網址

`/?skin=cat` 會導向《喵的破壞王》，`/?skin=snack` 會導向《上課偷吃零食》。
