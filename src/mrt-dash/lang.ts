import { translator } from '../i18n/tr';
import { soundtrack } from './music';

export const table = String.raw`
搶上捷運 — 2am 直播小遊戲 VTuber Playbox|MRT Rush — 2am VTuber Playbox|ギリギリ乗車ダッシュ — 2am VTuber Playbox|지하철 막차 돌진 — 2am VTuber Playbox
搶上捷運 3D 遊戲畫面|MRT Rush 3D game view|ギリギリ乗車ダッシュ 3Dゲーム画面|지하철 막차 돌진 3D 게임 화면
搶上捷運|MRT Rush|ギリギリ乗車ダッシュ|지하철 막차 돌진
返回大廳|Back to lobby|ロビーに戻る|로비로 돌아가기
大廳|Lobby|ロビー|로비
切換音效|Toggle sound|サウンド切り替え|소리 켜기/끄기
暫停遊戲|Pause game|ゲームを一時停止|게임 일시정지
揮拳揍飛擋路人潮|Punch the crowd out of your way|パンチで人混みを吹っ飛ばす|주먹으로 길 막는 사람 날리기
揍人|Punch|パンチ|펀치
空白鍵|Space|スペース|스페이스
← → 閃避 · ↑ 往前擠|← → Dodge · ↑ Push forward|← → よける · ↑ 前へ押し込む|← → 피하기 · ↑ 밀고 들어가기
空白鍵或右下 👊 揍人|Space or the 👊 button to punch|スペースか右下の 👊 でパンチ|스페이스나 오른쪽 아래 👊로 펀치
被擠出黃線外就搭不到這班車！|Pushed past the yellow line? You miss the train!|黄色い線の外に出たら乗り遅れ！|노란 선 밖으로 밀려나면 열차를 놓쳐요!
往前擠！|Push!|押し込め！|밀어붙여!
閃開湧下車的人潮，擋路的直接一拳揍飛！|Dodge the crowd pouring off the train. In your way? Punch them flying!|降りてくる人波をよけろ！邪魔する人はパンチで吹っ飛ばせ！|쏟아지는 인파를 피하고, 길을 막으면 한 방에 날려 버려요!
衝進月台|Rush the platform|ホームへ突撃|승강장 돌진
方向鍵・WASD 移動（可拖曳）· 空白鍵／右下按鈕 👊 揍人|Arrows / WASD or drag to move · Space or 👊 to punch|矢印キー・WASD・ドラッグで移動 · スペースか 👊 でパンチ|방향키·WASD·드래그로 이동 · 스페이스나 👊로 펀치
暫停擠車|Rush hour paused|ラッシュを一時停止|일시정지
車門逼逼聲暫時靜止中，準備好再繼續硬擠！|The door beeps are on hold. Squeeze back in when you're ready!|ドアの警告音もひと休み。準備ができたら、また押し込もう！|문 닫힘 경고음도 잠시 멈췄어요. 준비되면 다시 밀고 들어가요!
繼續擠車|Keep pushing|ラッシュに戻る|계속하기
重新開始|Restart|やり直す|다시 시작
回標題|Title|タイトル|타이틀
回大廳|Lobby|ロビー|로비
剛才撞飛你的上班族|The commuter who bumped you off|さっきあなたを突き飛ばした会社員|방금 당신을 날려 버린 직장인
刷新個人最佳！|New personal best!|自己ベスト更新！|개인 최고 기록 경신!
上午 08:00|08:00 AM|午前 08:00|오전 08:00
上午 {0}:{1}|{0}:{1} AM|午前 {0}:{1}|오전 {0}:{1}
沒擠上車！|Missed the train!|乗り遅れ！|열차를 놓쳤어요!
硬是撐過尖峰！|You beat rush hour!|ラッシュを耐え抜いた！|러시아워를 버텨 냈어요!
人|ppl|人|명
撐住時間|Held on|耐えた時間|버틴 시간
閃過人潮|Dodged|よけた人数|피한 사람
揍飛路人|Punched|飛ばした人数|날린 사람
你的捷運擠車類型|Your rush-hour type|あなたの通勤ラッシュタイプ|나의 출근길 유형
再衝下一班|Catch the next one|次の電車へダッシュ|다음 열차 도전
複製戰績|Copy score|結果をコピー|기록 복사
🏆 最佳 {0} 秒|🏆 Best {0}s|🏆 ベスト {0}秒|🏆 최고 {0}초
覺醒 {0}s|Wired {0}s|覚醒 {0}s|각성 {0}s
☕ 本局灌了 {0} 杯早八冰美式|☕ Iced americanos downed this run: {0}|☕ 飲み干した朝のアイスアメリカーノ：{0}杯|☕ 이번 판에 들이켠 아이스 아메리카노: {0}잔
距離下一個稱號「{0}」還差 {1} 秒|{1}s more to earn “{0}”|次の称号「{0}」まであと{1}秒|다음 칭호 「{0}」까지 {1}초 남았어요
恭喜達成最高傳說稱號！台北捷運最強通勤王！|Top rank reached! You are the king of the Taipei Metro commute!|最高の称号を獲得！台北メトロ最強の通勤王！|최고 칭호 달성! 타이베이 지하철 최강의 출근왕!
個人最佳紀錄：{0} 秒|Personal best: {0}s|自己ベスト：{0}秒|개인 최고 기록: {0}초
、灌了 {0} 杯冰美式|, iced americanos: {0}|、アイスアメリカーノ{0}杯|, 아이스 아메리카노 {0}잔
🚇【搶上捷運】我在早八尖峰硬撐了 {0} 秒、閃過 {1} 位人潮、一拳揍飛 {2} 人{3}！稱號：「{4}」（最後{5}）來挑戰我👉 https://jaylooloomi.github.io/vtuber-playbox/games/mrt-dash/|🚇 [MRT Rush] I survived the 8 AM crush for {0}s! Dodged: {1}, punched: {2}{3}. Rank: “{4}”. How it ended: {5}. Beat me 👉 https://jaylooloomi.github.io/vtuber-playbox/games/mrt-dash/|🚇【ギリギリ乗車ダッシュ】朝のラッシュを{0}秒耐えた！よけた人数{1}人、パンチで飛ばした人数{2}人{3}！称号：「{4}」（最後は{5}）挑戦してみて👉 https://jaylooloomi.github.io/vtuber-playbox/games/mrt-dash/|🚇 [지하철 막차 돌진] 아침 러시아워에서 {0}초 버텼어요! 피한 사람 {1}명, 펀치로 날린 사람 {2}명{3}! 칭호: 「{4}」 (마지막: {5}) 도전해 보세요 👉 https://jaylooloomi.github.io/vtuber-playbox/games/mrt-dash/
已複製戰績文案！快貼給朋友挑戰|Score copied! Paste it to challenge a friend|結果をコピーしました！友だちに送って挑戦しよう|기록을 복사했어요! 친구에게 보내 도전해 보세요
複製失敗，請手動截圖分享戰績！|Couldn't copy. Share a screenshot instead!|コピーできませんでした。スクショで共有してください！|복사하지 못했어요. 스크린샷으로 공유해 주세요!
全壘打！！|HOME RUN!!|ホームラン！！|홈런!!
清場神拳！|CLEARED!|一掃パンチ！|싹쓸이 펀치!
雙殺！|DOUBLE KO!|ダブルKO！|더블 KO!
通通閃開！|MOVE IT!|どいたどいた！|다 비켜!
震退！|STAGGERED!|よろけた！|휘청!
再補一拳！|ONE MORE!|もう一発！|한 방 더!
砰！|POW!|ドカッ！|퍽!
扁飛！|WHAM!|ぶっ飛べ！|날아가!
別擋路！|OUT OF MY WAY!|どいて！|길 막지 마!
讓開啦！|MOVE!|通して！|비켜요!
☕ 早八覺醒！|☕ WIDE AWAKE!|☕ 朝イチ覚醒！|☕ 카페인 각성!
護盾擋下！|BLOCKED!|ガード成功！|막아냈다!
借過啦！|COMING THROUGH!|通りまーす！|지나갈게요!
板南線 · 即將關門|Bannan Line · Doors closing|板南線 · まもなくドアが閉まります|반난선 · 곧 문이 닫힙니다
趕時間上班族|Late office worker|急ぐ会社員|지각 직전 직장인
被趕著打卡的上班族聯手擠出黃線|Squeezed over the line by office workers racing the clock|出勤打刻に急ぐ会社員の群れに線の外へ押し出された|출근 체크에 쫓긴 직장인들에게 노란 선 밖으로 밀려남
巨型後背包客|Giant backpacker|巨大リュックの人|초대형 배낭족
剛才頂飛你的大背包客|The backpacker who knocked you off|さっきあなたを弾き飛ばしたリュックの人|방금 당신을 튕겨 낸 배낭족
被沒背前面的巨型後背包狠狠頂出月台|Knocked off the platform by a giant backpack nobody took off|前に抱えていない巨大リュックにホームから弾き出された|앞으로 메지 않은 초대형 배낭에 승강장 밖으로 튕겨 나감
巨無霸行李箱旅客|Mega-suitcase traveller|特大スーツケースの旅行者|초대형 캐리어 여행객
剛才鏟飛你的行李箱旅客|The traveller who ploughed you off|さっきあなたをひいたスーツケースの人|방금 당신을 밀어 버린 캐리어 여행객
被 29 吋巨無霸行李箱當推土機鏟出黃線|Bulldozed over the line by a 29-inch mega suitcase|29インチの特大スーツケースにブルドーザーのごとく押し出された|29인치 초대형 캐리어에 불도저처럼 밀려남
滑手機暴衝族|Phone zombie|歩きスマホ族|스마트폰 좀비
剛才撞飛你的低頭暴衝族|The phone zombie who rammed you|さっきあなたに激突した歩きスマホの人|방금 당신을 들이받은 스마트폰 좀비
被只盯著手機螢幕的暴衝族正面撞飛|Rammed head-on by someone glued to their phone|スマホしか見ていない人に正面から突き飛ばされた|휴대폰만 보고 달려온 사람에게 정면으로 들이받힘
佛系目送車尾型|Zen Train-Watcher|悟りの見送りタイプ|해탈형 열차 배웅러
「沒關係，下一班三分鐘後就來…」|“It's fine, the next one is in three minutes…”|「大丈夫、次は3分後に来るし…」|“괜찮아, 다음 열차는 3분 뒤에 오니까…”
黃線邊緣求生型|Yellow Line Survivor|黄色い線のサバイバー|노란 선 생존자
腳尖永遠踩在月台警戒線上跳華爾滋|Forever waltzing on tiptoe along the platform edge|いつもつま先立ちで黄色い線の上をワルツ|언제나 까치발로 노란 선 위에서 왈츠를 춰요
公事包先塞型|Briefcase-First Boarder|カバンからねじ込むタイプ|가방부터 밀어 넣는 타입
堅信只要包包塞進車門，人就一定進得去|Firmly believes that if the bag fits, so do you|カバンさえ入れば人も乗れると信じている|가방만 들어가면 사람도 탈 수 있다고 굳게 믿어요
板南線老司機|Bannan Line Veteran|板南線のベテラン|반난선 베테랑
總能精準從兩個大背包之間無傷鑽過|Slips between two giant backpacks without a scratch|巨大リュック2つのすき間を無傷ですり抜ける|커다란 배낭 두 개 사이를 상처 하나 없이 빠져나가요
忠孝復興戰神|Zhongxiao Fuxing Warlord|忠孝復興駅の軍神|중샤오푸싱역의 전신
尖峰時刻逆流而上，站務員看了都點頭|Swims upstream at rush hour. Even the station staff nod in respect|ラッシュの流れに逆らって進み、駅員さんも思わずうなずく|러시아워를 거슬러 올라가니 역무원도 고개를 끄덕여요
傳說級滑門王者|Legendary Door Slider|伝説のすべり込み王|전설의 슬라이딩 탑승왕
逼逼聲響完最後 0.01 秒依然優雅進車廂！|0.01s after the last beep, still boards with elegance!|警告音が鳴り終わる0.01秒前でも優雅に乗車！|경고음이 끝나기 0.01초 전에도 우아하게 탑승해요!
`;
/** Track names and moods are notes for composers; the game never shows them. */
export const keep: string[] = [...soundtrack.tracks, ...soundtrack.ambients].flatMap((t) => [t.name, t.mood]);
export const hanOk: string[] = [];
export const { tr, localize } = translator(table);
