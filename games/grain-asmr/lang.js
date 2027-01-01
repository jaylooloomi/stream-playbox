import { translator } from '../../src/i18n/tr.ts';

// 繁中|English|日本語|한국어
export const table = String.raw`
‹ 回大廳|‹ Lobby|‹ ロビー|‹ 로비
穀物慢時光 · Grain ASMR|Grain ASMR|穀物のひととき · Grain ASMR|곡물 ASMR · Grain ASMR
｜穀物慢時光|｜Grain ASMR|｜穀物のひととき|｜곡물 ASMR
‹ 大廳|‹ Lobby|‹ ロビー|‹ 로비
第 {0} 輪|Round {0}|第{0}ラウンド|{0}라운드
音景|Soundscape|サウンド|배경 소리
晨光木桌|Morning table|朝の木のテーブル|아침 햇살 식탁
雨日茶室|Rainy tearoom|雨の日の茶室|비 오는 찻집
田間午風|Field breeze|田んぼの午後の風|들판의 오후 바람
暮色咖啡|Dusk café|夕暮れカフェ|해 질 녘 카페
月下小院|Moonlit yard|月夜の中庭|달빛 마당
只聽環境|Ambience only|環境音のみ|환경음만
只聽筷子|Chopsticks only|箸の音のみ|젓가락 소리만
白米|Rice|白米|쌀
玉米|Corn|コーン|옥수수
紅扁豆|Red lentil|赤レンズ豆|렌틸콩
綠豆|Mung bean|緑豆|녹두
赤豆|Adzuki|小豆|팥
黑米|Black rice|黒米|흑미
豌豆|Peas|えんどう豆|완두콩
黃豆|Soybean|大豆|노란콩
{0}・{1}|{0} + {1}|{0}・{1}|{0}·{1}
挑戰|Play|挑戦|도전
接手夾一盤 · 30 秒|Your turn · 30 seconds|挑戦してみる · 30秒|직접 해 보기 · 30초
換你夾一盤 · 30 秒|Your turn · 30 seconds|挑戦してみる · 30秒|직접 해 보기 · 30초
最高 {0} 分 · 換你夾 30 秒|Best {0} · Your turn, 30 seconds|ベスト{0}点 · 30秒で挑戦|최고 {0}점 · 30초 도전
按住拖曳，放手落碗。Shift 可夾一小撮，原地久按會夾碎。|Hold and drag, then release over a bowl. Hold Shift to grab a pinch. Squeezing too long in one place crushes the grain.|押したままドラッグし、器の上で離します。Shiftでひとつまみ。同じ場所で長くつまむとつぶれます。|누른 채 끌어서 그릇 위에서 놓으세요. Shift를 누르면 한 꼬집을 집어요. 제자리에서 오래 누르면 부서져요.
夾起 → 拖到碗裡 → 放手|Pick up → drag to a bowl → release|つまむ → 器へ運ぶ → 離す|집기 → 그릇으로 끌기 → 놓기
對 +2 · 錯 −1|Right +2 · Wrong −1|正解 +2 · ミス −1|정답 +2 · 오답 −1
左白米 · 右玉米|Rice left · Corn right|左は白米 · 右はコーン|왼쪽 쌀 · 오른쪽 옥수수
夾著不動會碎 · 放錯斷連夾|Keep moving · Misses end streaks|止まるとつぶれる · ミスで連続終了|멈추면 부서져요 · 틀리면 연속 끝
同盤再夾一次|Replay this tray|同じ盤面でもう一度|같은 판 다시 하기
秒|s|秒|초
分|pts|点|점
{0} 分|{0} pts|{0}点|{0}점
{0} 粒|×{0}|{0}粒|{0}알
錯{0}|✗{0}|✗{0}|✗{0}
單粒 ⇄ 一撮|One ⇄ Pinch|1粒 ⇄ まとめて|한 알 ⇄ 한 꼬집
一撮 ⇄ 單粒|Pinch ⇄ One|まとめて ⇄ 1粒|한 꼬집 ⇄ 한 알
回到觀賞|Watch|鑑賞へ|감상으로
暫停|Pause|一時停止|일시정지
繼續|Resume|再開|계속
開聲音|Sound|音を出す|소리 켜기
靜音|Mute|消音|음소거
隱藏|Hide|隠す|숨기기
換一盤|New tray|別の盤面|새 판
重來|Restart|やり直す|다시
{0} 連夾|{0} in a row|{0}連続|{0}연속
{0} 連中斷|Streak of {0} lost|{0}連続ストップ|{0}연속 끊김
進錯碗 −1|Wrong bowl −1|器ちがい −1|다른 그릇 −1
落在碗外|Missed the bowl|器の外|그릇 밖
超越最佳 {0}|Past your best {0}|ベスト超え {0}|최고 기록 돌파 {0}
最佳 {0}|Best {0}|ベスト {0}|최고 {0}
新紀錄！|New best!|新記録！|신기록!
第一盤，記下來了|First score on the board|初記録です|첫 기록이에요
這盤沒夾到，再試一次|Nothing caught this time. Try again|今回は取れず。もう一度|이번엔 못 집었어요. 다시 해 보세요
追平最佳紀錄|Tied your best|自己ベストタイ|최고 기록과 동점
差 {0} 分破紀錄|Beat your best with {0} more|新記録まであと{0}点|신기록까지 {0}점
上次 {0} 分（{1}）|Last time {0} pts ({1})|前回{0}点（{1}）|지난번 {0}점 ({1})
正確 {0} · 錯碗 {1}|Right {0} · Wrong bowl {1}|正解 {0} · 器ちがい {1}|정답 {0} · 다른 그릇 {1}
玉米 → 右碗|Corn → right bowl|コーン → 右の器|옥수수 → 오른쪽 그릇
白米 → 左碗|Rice → left bowl|白米 → 左の器|쌀 → 왼쪽 그릇
· 太偏會滑|· off center, may slip|· ずれると滑る|· 치우쳐서 미끄러워요
· 慢慢移|· move slowly|· ゆっくり|· 천천히
夾穩|Got it|つかんだ|잡았다
點單完成 +3|Order filled +3|注文達成 +3|주문 완료 +3
快移動，要碎了|Move, it’s cracking|早く、つぶれそう|빨리, 부서져요
滑落|Slipped|すべった|미끄러짐
夾碎|Crushed|つぶれた|부서짐
落碗|In the bowl|器の中へ|그릇에 쏙
再來一次|Try again|もう一度|다시 한번
夾碎了|Crushed|つぶれた|부서졌어요
滑掉了|Slipped away|すべり落ちた|미끄러졌어요
太快，掉了|Too fast, dropped it|速すぎて落とした|너무 빨라서 놓쳤어요
沒夾到|Nothing there|つかめなかった|못 집었어요
點單 +3|Order +3|注文 +3|주문 +3
連夾中，每粒 +1|On a streak, +1 each|連続中、1粒ごとに +1|연속 중, 한 알마다 +1
連對第 3 粒起每粒 +1|From 3 in a row, +1 each|3粒連続から1粒ごとに +1|3알 연속부터 한 알마다 +1
尚未落碗 · 先挑最外面一粒|Nothing landed yet · Start with an outer grain|まだ0粒 · 外側の粒から始めよう|아직 못 담았어요 · 바깥쪽 알부터 집어 보세요
進了錯碗|Wrong bowl|違う器へ|다른 그릇에 들어감
滑走了|Slipped away|すべり落ちた|미끄러짐
穩穩入碗|Safely in the bowl|きれいに器の中へ|그릇에 안착
{0} 秒 · {1}{2}|{0} s · {1}: {2}|{0}秒 · {1}、{2}|{0}초 · {1}, {2}
`;
/** @type {string[]} Chinese deliberately left as is. */
export const keep = [];
/** @type {string[]} */
export const hanOk = [];
export const { tr, localize } = translator(table);
